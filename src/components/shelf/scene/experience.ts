import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import type { BookInfo } from "../booksData";
import { createScene, type SceneHandles } from "./createScene";
import { createBooks, ensureBookLoaded, type BookEntity } from "./books";
import { CameraRig, FOCUS_POINT, BROWSE_VIEW } from "./cameraRig";
import { attachInteraction } from "./interaction";
import { Tweens } from "./tween";
import { disposeGltfRuntime } from "./gltf-runtime";

export type ShelfMode = "browsing" | "focusing" | "inspecting" | "returning";

export interface ShelfCallbacks {
  onRead(angle: number): void;
  onActiveIndex(index: number): void;
  onMode(mode: ShelfMode, bookIndex: number | null): void;
  onHover(book: BookInfo | null, clientX: number, clientY: number): void;
  onLoadProgress(loaded: number, failed: number, total: number): void;
}

export interface ShelfController {
  setReading(angle: number | null): void;
  select(index: number): void;
  deselect(): void;
  step(direction: -1 | 1): void;
  scrollToIndex(index: number): void;
  setSize(width: number, height: number): void;
  dispose(): void;
}

const HOVER_LIFT = 0.025;
const MAX_CONCURRENT_LOADS = 3;

export function createShelfExperience(
  canvas: HTMLCanvasElement,
  books: BookInfo[],
  modelUrls: Record<string, string | null>,
  callbacks: ShelfCallbacks,
): ShelfController {
  const reduceMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const speed = reduceMotion ? 0.25 : 1;

  let handles: SceneHandles;
  let entities: BookEntity[];
  let totalWidth: number;

  {
    // Layout is derived from the book size hints, so build books first for width.
    const probe = new THREE.Scene();
    const layout = createBooks(probe, books);
    totalWidth = layout.totalWidth;
    handles = createScene(canvas, totalWidth);
    layout.entities.forEach((e) => handles.scene.add(e.anchor));
    entities = layout.entities;
  }

  const { scene, camera, renderer } = handles;
  const rig = new CameraRig(camera, totalWidth, totalWidth / 2);
  const tweens = new Tweens();
  const raycaster = new THREE.Raycaster();
  const clock = new THREE.Clock();

  let mode: ShelfMode = "browsing";
  let reveal = 0;
  let reading = false;
  let flutter = 0;
  let selected: BookEntity | null = null;
  let controls: OrbitControls | null = null;
  let activeIndex = -1;
  let hovered: BookEntity | null = null;
  let pendingNdc: THREE.Vector2 | null = null;
  let pendingPointer: { x: number; y: number } | null = null;
  let rafId = 0;
  let disposed = false;
  let loadsInFlight = 0;

  const urlsAvailable = books.filter((b) => modelUrls[b.id]).length;

  const setMode = (next: ShelfMode) => {
    mode = next;
    callbacks.onMode(mode, selected ? selected.index : null);
  };

  const emitProgress = () => {
    const loaded = entities.filter((e) => e.loadState === "ready").length;
    const failed = entities.filter((e) => e.loadState === "failed").length;
    callbacks.onLoadProgress(loaded, failed, urlsAvailable);
  };

  const onBookLoadStateChange = () => {
    loadsInFlight = Math.max(0, loadsInFlight - 1);
    emitProgress();
  };

  const pumpLoadQueue = () => {
    if (loadsInFlight >= MAX_CONCURRENT_LOADS) return;
    const candidates = entities
      .filter((e) => e.loadState === "placeholder" && modelUrls[e.info.id])
      .sort((a, b) => {
        if (selected) {
          if (a === selected) return -1;
          if (b === selected) return 1;
        }
        return (
          Math.abs(a.anchor.position.x - rig.targetPosition) -
          Math.abs(b.anchor.position.x - rig.targetPosition)
        );
      });
    while (loadsInFlight < MAX_CONCURRENT_LOADS && candidates.length > 0) {
      const next = candidates.shift()!;
      loadsInFlight += 1;
      ensureBookLoaded(next, modelUrls, onBookLoadStateChange);
    }
  };

  const nearestIndex = (x: number): number => {
    let best = 0;
    let bestDist = Infinity;
    entities.forEach((e, i) => {
      const d = Math.abs(e.anchor.position.x - x);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    return best;
  };

  const updateActiveIndex = () => {
    const idx = nearestIndex(rig.targetPosition);
    if (idx !== activeIndex) {
      activeIndex = idx;
      callbacks.onActiveIndex(idx);
    }
  };

  const setHovered = (entity: BookEntity | null, clientX = 0, clientY = 0) => {
    if (hovered === entity) {
      if (entity) callbacks.onHover(entity.info, clientX, clientY);
      return;
    }
    if (hovered) hovered.hoverTarget = 0;
    hovered = entity;
    if (hovered) hovered.hoverTarget = HOVER_LIFT;
    callbacks.onHover(entity ? entity.info : null, clientX, clientY);
    canvas.style.cursor = entity ? "pointer" : "grab";
  };

  const raycastBook = (ndc: THREE.Vector2): BookEntity | null => {
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(
      entities.map((e) => e.hitMesh),
      false,
    );
    if (hits.length === 0) return null;
    const idx = hits[0].object.userData.bookIndex as number;
    return entities[idx] ?? null;
  };

  // --- Selection state machine -------------------------------------------

  const focusWorld = (entity: BookEntity) =>
    new THREE.Vector3(entity.anchor.position.x, FOCUS_POINT.y, FOCUS_POINT.z);

  const select = (index: number) => {
    const entity = entities[Math.max(0, Math.min(entities.length - 1, index))];
    if (mode === "inspecting" || mode === "focusing") {
      if (selected === entity) return;
      deselect(() => select(index));
      return;
    }
    if (mode !== "browsing") return;

    selected = entity;
    setHovered(null);
    setMode("focusing");
    pumpLoadQueue();
    rig.setTarget(entity.anchor.position.x);

    const fromPos = entity.content.position.clone();
    const toPos = focusWorld(entity).sub(entity.anchor.position);
    const fromRot = entity.content.rotation.y;
    const fromTilt = entity.content.rotation.z;
    const toRot = -Math.PI / 2; // cover faces the reader

    tweens.run({
      duration: 1.24 * speed,
      ease: t => t,
      onUpdate: (t) => {
        // Withdraw spine first. Only rotate once the back edge clears the row.
        const pull = THREE.MathUtils.smoothstep(t, 0, 0.58);
        const turn = THREE.MathUtils.smoothstep(t, 0.47, 1);
        const lift = THREE.MathUtils.smoothstep(t, 0.15, 0.85);
        reveal = THREE.MathUtils.smoothstep(t, 0.48, 1);
        const clearance = entity.info.size.depth / 2 + 0.065;
        entity.content.position.set(
          fromPos.x,
          THREE.MathUtils.lerp(fromPos.y, toPos.y, lift) + 0.018 * Math.sin(lift * Math.PI),
          THREE.MathUtils.lerp(fromPos.z, clearance, pull) + (toPos.z - clearance) * turn,
        );
        entity.content.rotation.x = 0.09 * Math.sin(pull * Math.PI);
        entity.content.rotation.y = THREE.MathUtils.lerp(fromRot, toRot, turn);
        entity.content.rotation.z = fromTilt * (1 - pull) - 0.055 * Math.sin(turn * Math.PI);
      },
      onComplete: () => {
        if (disposed) return;
        controls = new OrbitControls(camera, canvas);
        controls.target.copy(focusWorld(entity));
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.minDistance = 0.24;
        controls.maxDistance = 1.5;
        controls.minPolarAngle = Math.PI * 0.12;
        controls.maxPolarAngle = Math.PI * 0.88;
        controls.enablePan = true;
        controls.screenSpacePanning = true;
        controls.panSpeed = 0.7;
        controls.rotateSpeed = 0.85;
        controls.zoomSpeed = 0.7;
        controls.update();
        canvas.style.cursor = "grab";
        setMode("inspecting");
        flutter = reduceMotion ? 0 : 1.7;
      },
    });
  };

  const deselect = (after?: () => void) => {
    if ((mode !== "inspecting" && mode !== "focusing") || !selected) return;
    const entity = selected;
    const fromLook = controls?.target.clone() ?? camera.getWorldDirection(new THREE.Vector3()).add(camera.position);
    tweens.clear();
    const closingHinge = entity.content.getObjectByName("front-hinge");
    const closingAngle = closingHinge?.rotation.y ?? 0;
    if (closingHinge) closingHinge.visible = true;
    resetCover();
    reading = false;
    setMode("returning");

    controls?.dispose();
    controls = null;

    const fromCam = camera.position.clone();
    const pose = rig.browsePoseFor(entity.anchor.position.x);
    const fromPos = entity.content.position.clone();
    const fromRot = entity.content.rotation.y;
    const fromTilt = entity.content.rotation.z;

    const fromPitch = entity.content.rotation.x;
    const fromReveal = reveal;
    tweens.run({
      duration: (closingAngle ? 1.34 : 0.95) * speed,
      ease: t => t,
      onUpdate: (t) => {
        if (closingHinge && closingAngle) {
          closingHinge.rotation.y = closingAngle * (1 - THREE.MathUtils.smoothstep(t, 0, .3));
          t = Math.max(0, (t - .3) / .7);
        }
        const turn = THREE.MathUtils.smoothstep(t, 0, 0.53);
        const slide = THREE.MathUtils.smoothstep(t, 0.43, 1);
        reveal = fromReveal * (1 - turn);
        camera.position.lerpVectors(fromCam, pose.position, turn);
        camera.lookAt(new THREE.Vector3().lerpVectors(fromLook, pose.look, turn));
        entity.content.position.lerpVectors(fromPos, entity.home, slide);
        entity.content.rotation.x = fromPitch * (1 - turn);
        entity.content.rotation.y = THREE.MathUtils.lerp(fromRot, 0, turn);
        entity.content.rotation.z = THREE.MathUtils.lerp(fromTilt, entity.restTilt, turn);
      },
      onComplete: () => {
        if (disposed) return;
        entity.content.position.copy(entity.home);
        entity.content.rotation.y = 0;
        entity.content.rotation.z = entity.restTilt;
        selected = null;
        rig.snapTo(entity.anchor.position.x);
        setMode("browsing");
        after?.();
      },
    });
  };

  // --- Input wiring --------------------------------------------------------

  // Claim single-pointer gestures on the selected volume before OrbitControls.
  // Drags outside the book and two-finger zoom still belong to the camera.
  let gesture: { id: number; x: number; y: number; hinge?: THREE.Object3D } | null = null;
  const resetCover = () => {
    if (reading) return;
    flutter = 0;
    const hinge = selected?.content.getObjectByName("front-hinge");
    if (hinge) hinge.rotation.y = 0;
    gesture = null;
    if (controls) controls.enableRotate = true;
  };
  const startCover = (event: PointerEvent) => {
    if (gesture) {
      resetCover();
      return;
    }
    if (!event.isPrimary || event.button !== 0 || mode !== "inspecting" || !selected || !controls) return;
    const rect = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(
      2 * (event.clientX - rect.left) / rect.width - 1,
      1 - 2 * (event.clientY - rect.top) / rect.height,
    );
    if (raycastBook(point) !== selected) return;
    tweens.clear();
    flutter = 0;
    controls.enableRotate = false;
    gesture = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      hinge: selected.content.getObjectByName("front-hinge"),
    };
  };
  const pullCover = (event: PointerEvent) => {
    if (!gesture || gesture.id !== event.pointerId || !gesture.hinge) return;
    const drag = gesture.x - event.clientX;
    gesture.hinge.rotation.y = -Math.min(1.45, Math.max(0, drag) / Math.min(175, canvas.clientWidth * 0.32));
  };
  const releaseCover = (event: PointerEvent) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = gesture.x - event.clientX;
    const dy = Math.abs(gesture.y - event.clientY);
    const angle = Math.abs(gesture.hinge?.rotation.y ?? 0);
    resetCover();
    if (mode === "inspecting" && (Math.hypot(dx, dy) < 7 || (dx > 35 && dx > dy * 1.2))) {
      callbacks.onRead(angle);
    }
  };
  canvas.addEventListener("pointerdown", startCover, true);
  canvas.addEventListener("pointermove", pullCover);
  canvas.addEventListener("pointerup", releaseCover);
  canvas.addEventListener("pointercancel", resetCover);
  canvas.addEventListener("lostpointercapture", resetCover);

  const detachInput = attachInteraction(canvas, camera, {
    onDragScroll: (delta) => {
      if (mode === "browsing") rig.scrollBy(delta);
    },
    onWheel: (delta) => {
      if (mode === "browsing") rig.scrollBy(delta);
    },
    onTap: (ndc) => {
      if (mode === "inspecting" && !reading && raycastBook(ndc) !== selected) {
        deselect();
        return;
      }
      if (mode !== "browsing") return;
      const hit = raycastBook(ndc);
      if (hit) select(hit.index);
    },
    onPointerMove: (ndc, clientX, clientY) => {
      if (mode !== "browsing") return;
      pendingNdc = ndc;
      pendingPointer = { x: clientX, y: clientY };
    },
    onPointerLeave: () => {
      pendingNdc = null;
      setHovered(null);
    },
    onArrow: (direction) => {
      if (mode === "browsing") {
        const idx = Math.max(0, Math.min(entities.length - 1, activeIndex + direction));
        rig.setTarget(entities[idx].anchor.position.x);
      } else if (mode === "inspecting" && selected) {
        if (direction === 1) callbacks.onRead(0);
        else deselect();
      }
    },
    onEscape: () => {
      deselect();
    },
  });

  canvas.style.cursor = "grab";
  canvas.style.touchAction = "none";

  const onContextLost = (event: Event) => event.preventDefault();
  canvas.addEventListener("webglcontextlost", onContextLost);

  // --- Frame loop -----------------------------------------------------------

  let frame = 0;

  const loop = () => {
    if (disposed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);

    tweens.update(dt);
    rig.enabled = mode === "browsing" || mode === "focusing";
    rig.update(dt);
    handles.placeLamps(rig.position, camera.aspect);
    if (mode === "focusing") {
      camera.position.y = THREE.MathUtils.lerp(BROWSE_VIEW.y, FOCUS_POINT.y, reveal);
      camera.lookAt(camera.position.x, THREE.MathUtils.lerp(BROWSE_VIEW.lookY, FOCUS_POINT.y, reveal), 0);
    }
    if (mode === "inspecting" && !reading) controls?.update();
    if (flutter > 0 && selected) {
      flutter = Math.max(0, flutter - dt);
      const hinge = selected.content.getObjectByName("front-hinge");
      const phase = 1 - flutter / 1.7;
      if (hinge) hinge.rotation.y = -0.48 * Math.sin(phase * Math.PI) ** 2;
    }
    const compact = canvas.clientWidth < 800;
    if (reveal || camera.view?.enabled) {
      // Keep the cover clear as the reader zooms and soften the shelf behind it.
      if (scene.fog instanceof THREE.Fog) {
        const distance = controls ? controls.getDistance() : 0.67;
        scene.fog.near = distance + 0.06;
        scene.fog.far = scene.fog.near + 0.41 / Math.max(0.04, reveal);
        if (!reveal) {
          scene.fog.near = 2.4;
          scene.fog.far = 5.5;
        }
      }
      if (selected && reveal) {
        // Reserve room to the left of the hinge before the volume arrives.
        // The camera and spine stay fixed when the cover opens.
        const { height, depth, thickness } = selected.info.size;
        const distance = (controls?.getDistance() ?? 0.66) - thickness / 2;
        const width = canvas.clientWidth;
        const viewport = canvas.clientHeight;
        const maxWidth = width * (compact ? .84 : .275);
        const leaf = depth - .013;
        const minFov = 2 * Math.atan(leaf * viewport / (2 * distance * maxWidth));
        const fov = Math.max(compact ? 52 : 42, THREE.MathUtils.radToDeg(minFov));
        camera.fov = THREE.MathUtils.lerp(42, fov, reveal);
        const pixels = viewport / (2 * distance * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
        const spine = .5;
        const center = compact ? .5 : spine + (depth / 2 - .013) * pixels / width;
        const y = compact ? .39 : .50;
        camera.setViewOffset(camera.aspect, 1, camera.aspect * (.5 - center) * reveal, (.5 - y) * reveal, camera.aspect, 1);
        const style = canvas.parentElement!.style;
        style.setProperty("--cover-center", center * 100 + "%");
        if (reading) {
          const board = selected.content.getObjectByName("front-hinge");
          if (board) board.visible = !compact || board.rotation.y > -Math.PI / 2;

          style.setProperty("--spine-y", y * 100 + "%");
          style.setProperty("--page-width", leaf * pixels + "px");
          style.setProperty("--page-height", height * pixels + "px");
          style.setProperty("--focal-length", pixels * distance + "px");
          style.setProperty("--eye-x", (50 + 50 * (depth / 2 - .013) / leaf) + "%");
        }
      } else {
        camera.fov = 42;
        camera.clearViewOffset();
      }
    }

    // Hover raycast at most once per frame, from the latest pointer position.
    if (pendingNdc && mode === "browsing") {
      const hit = raycastBook(pendingNdc);
      setHovered(hit, pendingPointer?.x ?? 0, pendingPointer?.y ?? 0);
      pendingNdc = null;
    }

    // Damped hover lift.
    const liftAlpha = 1 - Math.exp(-10 * dt);
    for (const entity of entities) {
      if (entity === selected) continue;
      entity.hoverLift += (entity.hoverTarget - entity.hoverLift) * liftAlpha;
      entity.content.position.y = entity.home.y + entity.hoverLift;
    }

    frame += 1;
    if (frame % 20 === 0) {
      pumpLoadQueue();
      updateActiveIndex();
    }

    renderer.render(scene, camera);
  };

  updateActiveIndex();
  emitProgress();
  pumpLoadQueue();
  loop();

  return {
    setReading(angle) {
      if (!selected || !controls) return;
      const hinge = selected.content.getObjectByName("front-hinge");
      tweens.clear();
      flutter = 0;
      reading = angle !== null;
      if (!reading) {
        if (hinge) {
          const from = hinge.rotation.y;
          hinge.visible = true;
          tweens.run({
            duration: .56 * speed,
            onUpdate: t => { hinge.rotation.y = THREE.MathUtils.lerp(from, 0, t); },
          });
        }
        return;
      }
      const distance = controls.getDistance();
      controls.target.copy(focusWorld(selected));
      camera.position.copy(controls.target);
      camera.position.z += distance;
      camera.lookAt(controls.target);
      if (!hinge) return;
      const start = Math.max(angle ?? 0, -hinge.rotation.y);
      const { depth, thickness } = selected.info.size;
      const style = canvas.parentElement!.style;
      const openTo = (radians: number) => {
        hinge.rotation.y = -radians;
        // Match CSS perspective to the front board, including the offset
        // between the optical axis and the hinge on the left of the book.
        const lift = Math.sin(radians) / (distance - thickness / 2);
        const edge = (Math.cos(radians) - (depth / 2 - .013) * lift) / (1 - (depth - .013) * lift);
        style.setProperty("--inside-angle", Math.PI - radians + "rad");
        style.setProperty("--covered", THREE.MathUtils.clamp(edge, 0, 1) * 100 + "%");
      };
      openTo(start);
      tweens.run({
        duration: .72 * speed,
        onUpdate: t => openTo(THREE.MathUtils.lerp(start, Math.PI, t)),

      });
    },
    select,
    deselect: () => deselect(),
    step: (direction) => {
      if (mode === "inspecting" && selected) {
        const idx = Math.max(0, Math.min(entities.length - 1, selected.index + direction));
        if (idx !== selected.index) select(idx);
        return;
      }
      const idx = Math.max(0, Math.min(entities.length - 1, activeIndex + direction));
      rig.setTarget(entities[idx].anchor.position.x);
      updateActiveIndex();
    },
    scrollToIndex: (index) => {
      const idx = Math.max(0, Math.min(entities.length - 1, index));
      if (mode === "inspecting") {
        select(idx);
        return;
      }
      if (mode !== "browsing") return;
      rig.setTarget(entities[idx].anchor.position.x);
      updateActiveIndex();
    },
    setSize: (width, height) => {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      detachInput();
      canvas.removeEventListener("pointerdown", startCover, true);
      canvas.removeEventListener("pointermove", pullCover);
      canvas.removeEventListener("pointerup", releaseCover);
      canvas.removeEventListener("pointercancel", resetCover);
      canvas.removeEventListener("lostpointercapture", resetCover);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      controls?.dispose();
      tweens.clear();
      handles.dispose();
      disposeGltfRuntime();
    },
  };
}
