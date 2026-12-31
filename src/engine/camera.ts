// Camera for following the player and viewport management

export interface Camera {
  x: number;
  y: number;
  viewportWidth: number;
  viewportHeight: number;
}

export function createCamera(
  x: number,
  y: number,
  viewportWidth: number,
  viewportHeight: number
): Camera {
  return { x, y, viewportWidth, viewportHeight };
}

export function updateCamera(
  camera: Camera,
  targetX: number,
  targetY: number,
  mapWidth: number,
  mapHeight: number,
  tileSize: number
): void {
  // Center camera on target
  const halfViewWidth = (camera.viewportWidth / tileSize) / 2;
  const halfViewHeight = (camera.viewportHeight / tileSize) / 2;
  
  camera.x = targetX - halfViewWidth;
  camera.y = targetY - halfViewHeight;
  
  // Clamp to map bounds
  camera.x = Math.max(0, Math.min(camera.x, mapWidth - (camera.viewportWidth / tileSize)));
  camera.y = Math.max(0, Math.min(camera.y, mapHeight - (camera.viewportHeight / tileSize)));
}

export function worldToScreen(
  worldX: number,
  worldY: number,
  camera: Camera,
  tileSize: number
): { x: number; y: number } {
  return {
    x: (worldX - camera.x) * tileSize,
    y: (worldY - camera.y) * tileSize,
  };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: Camera,
  tileSize: number
): { x: number; y: number } {
  return {
    x: Math.floor(screenX / tileSize + camera.x),
    y: Math.floor(screenY / tileSize + camera.y),
  };
}
