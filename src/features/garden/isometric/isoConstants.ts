import {Dimensions} from 'react-native';

const SCREEN_WIDTH = Dimensions.get('window').width;
const GRID_PADDING = 24; // horizontal padding on each side

// ─── Tile Dimensions (responsive to screen + grid size) ─────────────────────

export function getTileDimensions(gridSize: number) {
  const availableWidth = SCREEN_WIDTH - GRID_PADDING * 2;
  // Tighter fit: divide by (gridSize + 1) so grid sits comfortably with margins
  const tileWidth = Math.floor(availableWidth / (gridSize + 1.2));
  const tileHeight = Math.floor(tileWidth / 2);
  return {tileWidth, tileHeight};
}

// ─── Isometric Coordinate Transform ─────────────────────────────────────────
// Maps grid (row, col) → screen (x, y) for isometric diamond layout.
// Row increases downward-left, col increases downward-right.

export function isoToScreen(
  row: number,
  col: number,
  gridSize: number,
  tileWidth: number,
  tileHeight: number,
): {x: number; y: number} {
  // Center the diamond horizontally
  const centerX = (gridSize - 1) * tileWidth / 2;
  const x = centerX + (col - row) * (tileWidth / 2);
  const y = (col + row) * (tileHeight / 2);
  return {x, y};
}

// ─── Grid Container Dimensions ──────────────────────────────────────────────

export function getGridDimensions(
  gridSize: number,
  tileWidth: number,
  tileHeight: number,
) {
  // Diamond width spans gridSize tiles in each direction
  const width = gridSize * tileWidth;

  const plantOverhang = tileHeight * 1.5; // space for plant sprites above top row
  const TILE_DEPTH = 3; // matches IsoTile DEPTH constant
  const groundDepth = 8; // matches IsoGroundPlate depth

  // The bottom-most tile (gridSize-1, gridSize-1) is at y = (gridSize-1) * tileHeight.
  // Below that position, the tile renders: spriteHeight + tileHeight + TILE_DEPTH.
  // Total = plantOverhang + maxTileY + tileContentHeight + groundDepth + padding.
  const maxTileY = (gridSize - 1) * tileHeight;
  const spriteHeight = tileHeight * 1.5;
  const tileContentHeight = spriteHeight + tileHeight + TILE_DEPTH;
  const height = plantOverhang + maxTileY + tileContentHeight + groundDepth + 8;

  return {width, height, plantOverhang};
}

// ─── Inverse: Screen → Iso Tile ─────────────────────────────────────────────
// Converts a touch (px, py) relative to the grid container into (row, col).
// Returns null if the point is outside any tile diamond.

export function screenToIso(
  px: number,
  py: number,
  gridSize: number,
  tileWidth: number,
  tileHeight: number,
): {row: number; col: number} | null {
  const centerX = (gridSize - 1) * tileWidth / 2;
  // Invert the isoToScreen transform (pure inverse — caller must
  // pre-adjust for any visual offset like sprite areas):
  //   x = centerX + (col - row) * (tileWidth / 2)
  //   y = (col + row) * (tileHeight / 2)
  const colMinusRow = (px - centerX) / (tileWidth / 2);
  const colPlusRow = py / (tileHeight / 2);
  const col = (colMinusRow + colPlusRow) / 2;
  const row = (colPlusRow - colMinusRow) / 2;

  const roundedRow = Math.floor(row);
  const roundedCol = Math.floor(col);

  // Check if within grid bounds
  if (roundedRow < 0 || roundedRow >= gridSize || roundedCol < 0 || roundedCol >= gridSize) {
    return null;
  }

  // Check if point is inside the diamond (not just the bounding box)
  // The fractional parts tell us where within the tile we are
  const fracRow = row - roundedRow;
  const fracCol = col - roundedCol;
  // In a diamond, the valid region is |fracRow - 0.5| + |fracCol - 0.5| <= 0.5
  if (Math.abs(fracRow - 0.5) + Math.abs(fracCol - 0.5) > 0.55) {
    // Slightly generous (0.55 instead of 0.5) for better touch feel
    return null;
  }

  return {row: roundedRow, col: roundedCol};
}

// ─── Depth-Sorted Render Order ──────────────────────────────────────────────
// Returns (row,col) pairs sorted back-to-front for correct z-ordering.
// Tiles with lower (row+col) are "further away" and render first.

export function getDepthOrder(gridSize: number): {row: number; col: number; depth: number}[] {
  const plots: {row: number; col: number; depth: number}[] = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      plots.push({row: r, col: c, depth: r + c});
    }
  }
  // Sort by depth (back to front), then by col within same depth
  plots.sort((a, b) => a.depth - b.depth || a.col - b.col);
  return plots;
}
