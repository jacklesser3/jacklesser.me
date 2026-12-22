import { drawBinding, stampCover } from "../binding";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { surfaceTexture } from "./surfaces";
import type { BookInfo } from "../booksData";
import { loadGltf } from "./gltf-runtime";

const SLOT_GAP = 0.006;
const LEAN_ANGLE = THREE.MathUtils.degToRad(4);

export type BookLoadState = "placeholder" | "loading" | "ready" | "failed";

export interface BookEntity {
  info: BookInfo;
  index: number;
  /** Static anchor at the book's shelf slot; never animated. */
  anchor: THREE.Group;
  /**
   * Animated holder whose origin is the book's geometric center. Hover lift
   * and the pull-forward inspection tween move/rotate this group.
   */
  content: THREE.Group;
  /** Content-group position when the book is resting in its slot. */
  home: THREE.Vector3;
  restTilt: number;
  /** Invisible padded box used for pointer raycasts. */
  hitMesh: THREE.Mesh;
  loadState: BookLoadState;
  hoverLift: number;
  hoverTarget: number;
}

export interface ShelfLayout {
  entities: BookEntity[];
  totalWidth: number;
}

export function createBooks(scene: THREE.Scene, books: BookInfo[]): ShelfLayout {
  const entities: BookEntity[] = [];
  let cursor = 0;

  books.forEach((info, index) => {
    const { height, thickness, depth } = info.size;
    const pitch = thickness + SLOT_GAP;
    const neighbor = books[index + 1];
    const lean = neighbor && info.id === "into-the-woods" ? LEAN_ANGLE : 0;
    const sin = Math.sin(lean);
    const cos = Math.cos(lean);
    const x = cursor + (thickness * cos + height * sin + SLOT_GAP) / 2;
    if (lean) {
      // Leave room at the foot for the next spine to meet the tilted edge above it.
      const contactHeight = Math.min(height * cos, neighbor.size.height);
      cursor += thickness * cos + Math.tan(lean) * contactHeight;
    } else {
      cursor += pitch;
    }

    const anchor = new THREE.Group();
    anchor.position.set(x, 0, 0);
    anchor.name = `book-anchor-${info.id}`;

    // Stagger the spines slightly while keeping every book on the board.
    const setback = ((index * 7) % 11) * 0.0005;
    const home = new THREE.Vector3(0, (height * cos + thickness * sin) / 2, -depth / 2 - setback);
    const content = new THREE.Group();
    content.name = `book-content-${info.id}`;
    content.position.copy(home);
    content.rotation.z = -lean;
    content.add(createPlaceholderVolume(info, index));

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(pitch, height + 0.02, depth),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.userData.bookIndex = index;
    content.add(hitMesh);

    anchor.add(content);
    scene.add(anchor);

    entities.push({
      info,
      index,
      anchor,
      content,
      home,
      restTilt: -lean,
      hitMesh,
      loadState: "placeholder",
      hoverLift: 0,
      hoverTarget: 0,
    });
  });

  return { entities, totalWidth: cursor };
}

/**
 * Clothbound stand-in rendered until (or in place of) the Mint model:
 * cloth case, cream text block on the top edge, and foil rules on the spine.
 * All parts are positioned relative to the book's geometric center.
 */
function createPlaceholderVolume(info: BookInfo, index: number): THREE.Group {
  const { height, thickness, depth } = info.size;
  const volume = new THREE.Group();
  volume.name = `book-placeholder-${info.id}`;

  const weave = surfaceTexture(64, 64, (x, y, noise) => {
    const shade = 128 + Math.sin(x*2+y)*8 + (noise - 0.5) * 105;
    return [shade, shade, shade];
  });
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping;
  weave.repeat.set(3, 5);
  const cloth = new THREE.MeshStandardMaterial({
    color: info.cloth,
    roughness: 0.58,
    bumpMap: weave,
    bumpScale: 0.00045,
  });
  const letteredCloth = bindingMaterial(createSpineTexture(info, index), weave,
    context => stampSpine(context, info, index));

  const coverThickness = 0.003;
  const spineDepth = 0.014;
  const spine = new THREE.Mesh(
    new RoundedBoxGeometry(thickness, height, spineDepth, 3, 0.0035),
    [cloth, cloth, cloth, cloth, letteredCloth, cloth],
  );
  spine.position.z = (depth - spineDepth) / 2;
  volume.add(spine);

  const coverDepth = depth - spineDepth + 0.001;
  const coverGeometry = new RoundedBoxGeometry(coverThickness, height, coverDepth, 2, 0.0014);
  const hinge = new THREE.Group();
  hinge.name = "front-hinge";
  hinge.position.set(thickness / 2, 0, coverDepth - depth / 2);
  volume.add(hinge);
  for (const side of [-1, 1]) {
    const cover = new THREE.Mesh(coverGeometry, cloth);
    cover.position.x = side * (thickness - coverThickness) / 2;
    cover.position.z = (coverDepth - depth) / 2;
    if (side === 1) {
      cover.position.sub(hinge.position);
      cover.castShadow = cover.receiveShadow = true;
      hinge.add(cover);
    } else volume.add(cover);
  }

  const pageEdges = surfaceTexture(128, 64, (x, _y, noise) => {
    const line = x % 5 === 0 ? -28 : 0;
    const shade = line + (noise - 0.5) * 12;
    return [226 + shade, 213 + shade, 186 + shade];
  });
  pageEdges.colorSpace = THREE.SRGBColorSpace;
  // The +X face is the title page revealed beneath the hinged cover.
  const titlePage = new THREE.MeshStandardMaterial({ map: createLabelTexture(info), roughness: 0.94 });
  const edges = new THREE.MeshStandardMaterial({ map: pageEdges, roughness: 0.94 });
  const block = new THREE.Mesh(
    new THREE.BoxGeometry(thickness - coverThickness * 2, height - 0.009, depth - 0.012),
    [titlePage, edges, edges, edges, edges, edges],
  );
  volume.add(block);
  for (const part of volume.children) {
    part.castShadow = true;
    part.receiveShadow = true;
  }

  const artwork = document.createElement("canvas");
  drawBinding(artwork, info);
  const texture = new THREE.CanvasTexture(artwork);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(coverDepth - 0.001, height - 0.002),
    bindingMaterial(texture, weave, context => stampCover(context, info, index)),
  );
  front.rotation.y = Math.PI / 2;
  front.position.set(0.00015, 0, -coverDepth / 2);
  hinge.add(front);

  return volume;
}

// Green controls roughness and blue controls metalness in Three.js. Packing
// both into one linear texture keeps the foil aligned down to the finest rule.
function bindingMaterial(
  artwork: THREE.CanvasTexture,
  grain: THREE.Texture,
  stamp: (context: CanvasRenderingContext2D) => void,
) {
  const finish = document.createElement("canvas");
  finish.width = artwork.image.width;
  finish.height = artwork.image.height;
  const context = finish.getContext("2d")!;
  context.fillStyle = "rgb(0, 148, 0)"; // Matte leather
  context.fillRect(0, 0, finish.width, finish.height);
  context.fillStyle = context.strokeStyle = "rgb(0, 87, 75)"; // Satin gold
  stamp(context);
  const mask = new THREE.CanvasTexture(finish);
  mask.anisotropy = artwork.anisotropy;
  return new THREE.MeshStandardMaterial({
    map: artwork,
    metalness: 1,
    metalnessMap: mask,
    roughness: 1,
    roughnessMap: mask,
    bumpMap: grain,
    bumpScale: 0.00035,
  });
}

function createSpineTexture(info: BookInfo, index: number): THREE.CanvasTexture {
  const texture = surfaceTexture(128, 768, (x, y, noise) => {
    const edgeShade = 40 * Math.pow(Math.abs(x / 64 - 1), 3);
    const shade = 255 - edgeShade - (x % 2 + y % 2) * 4 - noise * 12;
    return [shade, shade, shade];
  });
  const canvas = texture.image as HTMLCanvasElement;
  const context = canvas.getContext("2d")!;
  context.globalCompositeOperation = "multiply";
  context.fillStyle = info.cloth;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = "source-over";

  context.fillStyle = info.foil;
  stampSpine(context, info, index);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function stampSpine(context: CanvasRenderingContext2D, info: BookInfo, index: number) {
  const rules = [40, 49, 684, 693];
  context.textAlign = "center";
  context.font = "27px Georgia, serif";
  context.fillText(String(index+1).padStart(2,"0"),64,735);
  for (const y of rules) context.fillRect(16, y, 96, 3);

  context.save();
  context.translate(64, 366);
  context.rotate(Math.PI / 2);
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `${index % 3 === 0 ? "italic " : ""}42px Georgia, serif`;
  context.fillText(info.title, 0, 0, 580);
  context.restore();
}

function createLabelTexture(info: BookInfo): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 656;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#f5edda";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = info.foil;
  ctx.lineWidth = 5;
  ctx.strokeRect(26, 26, canvas.width - 52, canvas.height - 52);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

  ctx.textAlign = "center";
  ctx.fillStyle = "#8a6f4d";
  ctx.font = "600 22px system-ui, sans-serif";
  ctx.fillText(info.kind.toUpperCase().split("").join("  "), canvas.width / 2, 118);

  // Word-wrapped serif title.
  ctx.fillStyle = "#2a2118";
  ctx.font = "italic 58px Georgia, serif";
  const words = info.title.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const attempt = line ? `${line} ${word}` : word;
    if (ctx.measureText(attempt).width > 380 && line) {
      lines.push(line);
      line = word;
    } else {
      line = attempt;
    }
  }
  if (line) lines.push(line);
  const lineHeight = 70;
  const startY = canvas.height / 2 + 20 - ((lines.length - 1) * lineHeight) / 2;
  lines.forEach((text, i) => ctx.fillText(text, canvas.width / 2, startY + i * lineHeight));

  // Foil diamond ornament below the title.
  ctx.fillStyle = info.foil;
  const cx = canvas.width / 2;
  const cy = startY + lines.length * lineHeight + 26;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 14);
  ctx.lineTo(cx + 11, cy);
  ctx.lineTo(cx, cy + 14);
  ctx.lineTo(cx - 11, cy);
  ctx.closePath();
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Kick off (at most once) the Mint GLB load for a book and swap it in when ready. */
export function ensureBookLoaded(
  entity: BookEntity,
  modelUrls: Record<string, string | null>,
  onStateChange: (entity: BookEntity) => void,
): void {
  if (entity.loadState !== "placeholder") return;
  const url = modelUrls[entity.info.id];
  if (!url) return;

  entity.loadState = "loading";
  loadGltf(url)
    .then((gltf) => {
      const model = normalizeBookModel(gltf.scene, entity.info);
      const placeholder = entity.content.getObjectByName(`book-placeholder-${entity.info.id}`);
      if (placeholder) {
        entity.content.remove(placeholder);
        disposeObject(placeholder);
      }
      entity.content.add(model);
      entity.loadState = "ready";
      onStateChange(entity);
    })
    .catch(() => {
      // Keep the labeled placeholder volume; latch the failure.
      entity.loadState = "failed";
      onStateChange(entity);
    });
}

/**
 * Orient and fit a generated hardcover into its slot: height along Y,
 * thickness along X (spine facing the viewer), centered on the holder origin.
 */
function normalizeBookModel(root: THREE.Object3D, info: BookInfo): THREE.Object3D {
  const holder = new THREE.Group();
  holder.name = `book-model-${info.id}`;
  holder.add(root);

  // Step 1: largest dimension becomes height (Y).
  let size = measure(holder);
  if (size.x >= size.y && size.x >= size.z) root.rotation.z = Math.PI / 2;
  else if (size.z >= size.y && size.z >= size.x) root.rotation.x = -Math.PI / 2;

  // Step 2: thickness (smallest of the remaining two) becomes X.
  size = measure(holder);
  if (size.x > size.z) root.rotation.y += Math.PI / 2;

  // Fit within the slot while preserving proportions.
  size = measure(holder);
  const scale = Math.min(
    info.size.height / size.y,
    (info.size.thickness * 1.05) / size.x,
    (info.size.depth * 1.1) / size.z,
  );
  holder.scale.setScalar(scale);

  // Center the fitted model on the holder origin.
  const box = new THREE.Box3().setFromObject(holder);
  const center = box.getCenter(new THREE.Vector3());
  holder.position.sub(center);

  holder.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return holder;
}

function measure(object: THREE.Object3D): THREE.Vector3 {
  object.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
}

export function disposeObject(object: THREE.Object3D): void {
  const textures = new Set<THREE.Texture>();
  object.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const material of mats) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) textures.add(value);
        }
        material.dispose();
      }
    }
  });
  textures.forEach((texture) => texture.dispose());
}
