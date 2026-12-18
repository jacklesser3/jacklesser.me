import * as THREE from "three";

/** Deterministic surface variation keeps the materials stable between visits. */
export function surfaceTexture(
  width: number,
  height: number,
  colorAt: (x: number, y: number, noise: number) => [number, number, number],
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(width, height);
  let seed = 17;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const [r, g, b] = colorAt(x, y, seed / 4294967296);
      image.data.set([r, g, b, 255], (y * width + x) * 4);
    }
  }
  context.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

export function createWoodTexture(): THREE.CanvasTexture {
  const texture = surfaceTexture(2048, 256, (x, y, noise) => {
    const grain = y + 10 * Math.sin(x / 290 + y / 46) + 4 * Math.sin(x / 110 + y / 28);
    const tone = 4 * Math.sin(grain / 15) + 2 * Math.sin(grain / 4.1);
    const pores = -3 * Math.pow(Math.max(0, Math.sin(grain * 2.4)), 6);
    const shade = tone + pores + (noise - 0.5) * 6;
    return [103 + shade, 63 + shade * 0.75, 40 + shade * 0.5];
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
