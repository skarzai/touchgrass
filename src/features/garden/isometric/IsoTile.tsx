import React from 'react';
import Svg, {Path} from 'react-native-svg';
import {colors as themeColors} from '../../../shared/theme/colors';

export type TileType = 'grass' | 'planted' | 'locked' | 'empty' | 'watered';

interface IsoTileProps {
  tileWidth: number;
  tileHeight: number;
  type: TileType;
}

// Color palettes for each tile type (top face, left face, right face)
// All types stay within a tight green range so the grid reads as one cohesive surface.
// Differences are subtle tonal shifts — empty is slightly lighter, locked slightly darker.
const TILE_COLORS: Record<TileType, {top: string; left: string; right: string; stroke: string}> = {
  grass: {
    top: '#498840',
    left: '#346830',
    right: '#3E7838',
    stroke: '#2C5828',
  },
  planted: {
    top: '#4A7E3C',
    left: '#346430',
    right: '#3E7236',
    stroke: '#2C5428',
  },
  locked: {
    top: '#3A6038',
    left: '#2A4828',
    right: '#305430',
    stroke: '#223C22',
  },
  empty: {
    top: '#4C8A42',
    left: '#386C34',
    right: '#407C3A',
    stroke: '#305C2C',
  },
  watered: {
    top: '#3E7A50',
    left: '#2C5E3E',
    right: '#346A46',
    stroke: '#244E36',
  },
};

// Tile thickness (height of the side faces) — thin since ground plate provides depth
const DEPTH = 3;

export function IsoTile({tileWidth, tileHeight, type}: IsoTileProps) {
  const colors = TILE_COLORS[type];
  const w = tileWidth;
  const h = tileHeight;
  const d = DEPTH; // extrusion depth for 3D look

  // Diamond points (top face)
  const top = `${w / 2},0`;
  const right = `${w},${h / 2}`;
  const bottom = `${w / 2},${h}`;
  const left = `0,${h / 2}`;

  // Top face path
  const topFace = `M${top} L${right} L${bottom} L${left} Z`;

  // Left face (extruded side) — from left point down
  const leftFace = `M${left} L${bottom} L${w / 2},${h + d} L0,${h / 2 + d} Z`;

  // Right face (extruded side) — from right point down
  const rightFace = `M${right} L${bottom} L${w / 2},${h + d} L${w},${h / 2 + d} Z`;

  // Inner highlight line along top-right edge for subtle definition
  const highlight = `M${top} L${right}`;

  return (
    <Svg width={w} height={h + d} viewBox={`0 0 ${w} ${h + d}`}>
      {/* Left side face */}
      <Path d={leftFace} fill={colors.left} />
      {/* Right side face */}
      <Path d={rightFace} fill={colors.right} />
      {/* Top face */}
      <Path d={topFace} fill={colors.top} stroke={colors.stroke} strokeWidth={0.5} />
      {/* Subtle highlight on top-right edge (light source from top-right) */}
      <Path d={highlight} stroke={`${themeColors.textPrimary}0F`} strokeWidth={0.5} fill="none" />
    </Svg>
  );
}
