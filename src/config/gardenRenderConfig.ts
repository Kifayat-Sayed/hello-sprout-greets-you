export const GARDEN_RENDER_CONFIG = {
  camera: { near: 0.05, far: 300 },
  pixelRatio: { story: 1, low: 1.25, max: 1.5 },
  flowerLod: { nearDistance: 24, farGeometryScale: 0.25, updateDistance: 0.7, chunkCount: 2 },
} as const;