import React from 'react';
import Svg, {ClipPath, Defs, Path, Rect} from 'react-native-svg';
import {colors} from '../../../shared/theme/colors';

interface IsoGroundPlateProps {
  gridSize: number;
  tileWidth: number;
  tileHeight: number;
}

// Draws a subtle isometric raised-bed beneath all garden tiles.
// Only the front-facing depth edge is visible (bottom of the island).
// A clip rect prevents the side faces from extending beyond the tile area.
export function IsoGroundPlate({gridSize, tileWidth, tileHeight}: IsoGroundPlateProps) {
  const depth = 8; // thickness of the island edge

  // Diamond matches the tile grid footprint exactly (no padding)
  const w = gridSize * tileWidth;
  const h = gridSize * tileHeight;

  // Diamond corner points
  const top = `${w / 2},0`;
  const right = `${w},${h / 2}`;
  const bottom = `${w / 2},${h}`;
  const left = `0,${h / 2}`;

  // Faces
  const topFace = `M${top} L${right} L${bottom} L${left} Z`;
  const leftFace = `M${left} L${bottom} L${w / 2},${h + depth} L0,${h / 2 + depth} Z`;
  const rightFace = `M${right} L${bottom} L${w / 2},${h + depth} L${w},${h / 2 + depth} Z`;

  // Aggressive clip — only the bottom front edge is visible.
  // This hides the left/right side face leakage at the diamond's L/R vertices.
  const clipY = h * 0.75;

  return (
    <Svg
      width={w}
      height={h + depth}
      viewBox={`0 0 ${w} ${h + depth}`}
      style={{position: 'absolute', left: 0, top: 0}}>
      <Defs>
        <ClipPath id="groundClip">
          <Rect x={0} y={clipY} width={w} height={h + depth - clipY} />
        </ClipPath>
      </Defs>

      {/* Clipped side faces — only bottom-front edge visible */}
      <Path d={leftFace} fill={colors.surface} opacity={0.9} clipPath="url(#groundClip)" />
      <Path d={rightFace} fill={colors.surfaceLight} opacity={0.9} clipPath="url(#groundClip)" />

      {/* Top face — very subtle fill, mostly covered by tiles */}
      <Path
        d={topFace}
        fill={colors.surface}
        opacity={0.12}
      />
    </Svg>
  );
}
