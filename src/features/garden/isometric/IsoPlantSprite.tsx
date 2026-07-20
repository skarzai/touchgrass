import React from 'react';
import Svg, {Circle, Ellipse, Line, Path, Rect} from 'react-native-svg';
import type {PlotGrowthStage} from '../plantSpecies';
import {getSpeciesById} from '../plantSpecies';

// ─── Species color + shape config ───────────────────────────────────────────

export type SpriteShape = 'flower' | 'tree' | 'cactus' | 'mushroom' | 'crystal';

interface SpriteConfig {
  primary: string;
  secondary: string;
  stem: string;
  shape: SpriteShape;
}

const SPRITE_CONFIGS: Record<string, SpriteConfig> = {
  daisy:          {primary: '#FFD700', secondary: '#FFFFFF', stem: '#4A7C59', shape: 'flower'},
  sunflower:      {primary: '#FFA500', secondary: '#8B6914', stem: '#4A7C59', shape: 'flower'},
  tulip:          {primary: '#FF69B4', secondary: '#FF1493', stem: '#4A7C59', shape: 'flower'},
  cactus:         {primary: '#2D8B4E', secondary: '#1A5C32', stem: '#2D8B4E', shape: 'cactus'},
  bonsai:         {primary: '#228B22', secondary: '#006400', stem: '#8B4513', shape: 'tree'},
  mushroom:       {primary: '#CD853F', secondary: '#FAEBD7', stem: '#D2B48C', shape: 'mushroom'},
  cherry_blossom: {primary: '#FFB7C5', secondary: '#FF69B4', stem: '#4A7C59', shape: 'flower'},
  crystal_flower: {primary: '#B19CD9', secondary: '#E6E6FA', stem: '#9370DB', shape: 'crystal'},
};

function getConfig(speciesId: string): SpriteConfig {
  return SPRITE_CONFIGS[speciesId] ?? SPRITE_CONFIGS.daisy;
}

// ─── Component ──────────────────────────────────────────────────────────────

interface IsoPlantSpriteProps {
  speciesId: string;
  stage: PlotGrowthStage;
  tileWidth: number;
}

export function IsoPlantSprite({speciesId, stage, tileWidth}: IsoPlantSpriteProps) {
  const config = getConfig(speciesId);
  const size = tileWidth * 0.8; // sprite canvas size
  const cx = size / 2;          // center x

  if (stage === 'dead') {
    return <DeadSprite size={size} cx={cx} />;
  }
  if (stage === 'wilting') {
    return <WiltingSprite size={size} cx={cx} config={config} />;
  }

  switch (stage) {
    case 'seed':
      return <SeedSprite size={size} cx={cx} />;
    case 'sprout':
      return <SproutSprite size={size} cx={cx} config={config} />;
    case 'growing':
      return <GrowingSprite size={size} cx={cx} config={config} />;
    case 'mature':
      return <MatureSprite size={size} cx={cx} config={config} />;
    default:
      return null;
  }
}

// ─── Stage Sprites ──────────────────────────────────────────────────────────

function SeedSprite({size, cx}: {size: number; cx: number}) {
  const ground = size * 0.85;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Ground mound */}
      <Ellipse cx={cx} cy={ground} rx={size * 0.2} ry={size * 0.08} fill="#8B6914" opacity={0.6} />
      {/* Seed */}
      <Ellipse cx={cx} cy={ground - size * 0.06} rx={size * 0.08} ry={size * 0.05} fill="#A0522D" />
    </Svg>
  );
}

function SproutSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  const stemTop = size * 0.5;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Stem */}
      <Line x1={cx} y1={ground} x2={cx} y2={stemTop} stroke={config.stem} strokeWidth={2} strokeLinecap="round" />
      {/* Two small leaves */}
      <Ellipse cx={cx - size * 0.08} cy={stemTop + size * 0.08} rx={size * 0.07} ry={size * 0.04}
        fill={config.stem} transform={`rotate(-30 ${cx - size * 0.08} ${stemTop + size * 0.08})`} />
      <Ellipse cx={cx + size * 0.08} cy={stemTop + size * 0.03} rx={size * 0.07} ry={size * 0.04}
        fill={config.stem} transform={`rotate(30 ${cx + size * 0.08} ${stemTop + size * 0.03})`} />
      {/* Tip leaf */}
      <Ellipse cx={cx} cy={stemTop - size * 0.02} rx={size * 0.05} ry={size * 0.06}
        fill="#6BBF47" />
    </Svg>
  );
}

function GrowingSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  const stemTop = size * 0.3;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Thicker stem */}
      <Line x1={cx} y1={ground} x2={cx} y2={stemTop} stroke={config.stem} strokeWidth={3} strokeLinecap="round" />
      {/* Multiple leaves */}
      <Ellipse cx={cx - size * 0.14} cy={ground - size * 0.2} rx={size * 0.1} ry={size * 0.05}
        fill={config.stem} transform={`rotate(-35 ${cx - size * 0.14} ${ground - size * 0.2})`} />
      <Ellipse cx={cx + size * 0.14} cy={ground - size * 0.28} rx={size * 0.1} ry={size * 0.05}
        fill={config.stem} transform={`rotate(35 ${cx + size * 0.14} ${ground - size * 0.28})`} />
      <Ellipse cx={cx - size * 0.1} cy={ground - size * 0.4} rx={size * 0.09} ry={size * 0.045}
        fill="#6BBF47" transform={`rotate(-25 ${cx - size * 0.1} ${ground - size * 0.4})`} />
      <Ellipse cx={cx + size * 0.1} cy={ground - size * 0.48} rx={size * 0.09} ry={size * 0.045}
        fill="#6BBF47" transform={`rotate(25 ${cx + size * 0.1} ${ground - size * 0.48})`} />
      {/* Bud at top (hint of what's coming) */}
      <Circle cx={cx} cy={stemTop} r={size * 0.06} fill={config.primary} opacity={0.5} />
    </Svg>
  );
}

function MatureSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  switch (config.shape) {
    case 'flower':
      return <FlowerSprite size={size} cx={cx} config={config} />;
    case 'tree':
      return <TreeSprite size={size} cx={cx} config={config} />;
    case 'cactus':
      return <CactusSprite size={size} cx={cx} config={config} />;
    case 'mushroom':
      return <MushroomSprite size={size} cx={cx} config={config} />;
    case 'crystal':
      return <CrystalSprite size={size} cx={cx} config={config} />;
    default:
      return <FlowerSprite size={size} cx={cx} config={config} />;
  }
}

// ─── Mature shape variants ──────────────────────────────────────────────────

function FlowerSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  const stemTop = size * 0.28;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Line x1={cx} y1={ground} x2={cx} y2={stemTop + size * 0.08} stroke={config.stem} strokeWidth={3} strokeLinecap="round" />
      {/* Leaves on stem */}
      <Ellipse cx={cx - size * 0.12} cy={ground - size * 0.22} rx={size * 0.09} ry={size * 0.04}
        fill={config.stem} transform={`rotate(-35 ${cx - size * 0.12} ${ground - size * 0.22})`} />
      <Ellipse cx={cx + size * 0.12} cy={ground - size * 0.34} rx={size * 0.09} ry={size * 0.04}
        fill={config.stem} transform={`rotate(35 ${cx + size * 0.12} ${ground - size * 0.34})`} />
      {/* Petals */}
      {[0, 60, 120, 180, 240, 300].map(angle => (
        <Ellipse
          key={angle}
          cx={cx + Math.cos((angle * Math.PI) / 180) * size * 0.1}
          cy={stemTop + Math.sin((angle * Math.PI) / 180) * size * 0.1}
          rx={size * 0.07}
          ry={size * 0.1}
          fill={config.primary}
          opacity={0.9}
          transform={`rotate(${angle} ${cx + Math.cos((angle * Math.PI) / 180) * size * 0.1} ${stemTop + Math.sin((angle * Math.PI) / 180) * size * 0.1})`}
        />
      ))}
      {/* Center */}
      <Circle cx={cx} cy={stemTop} r={size * 0.06} fill={config.secondary} />
    </Svg>
  );
}

function TreeSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Trunk */}
      <Rect x={cx - size * 0.04} y={size * 0.45} width={size * 0.08} height={ground - size * 0.45}
        fill={config.stem} rx={2} />
      {/* Canopy layers */}
      <Ellipse cx={cx} cy={size * 0.32} rx={size * 0.22} ry={size * 0.18} fill={config.secondary} />
      <Ellipse cx={cx} cy={size * 0.22} rx={size * 0.18} ry={size * 0.15} fill={config.primary} />
      <Ellipse cx={cx - size * 0.08} cy={size * 0.38} rx={size * 0.14} ry={size * 0.1} fill={config.primary} opacity={0.8} />
      <Ellipse cx={cx + size * 0.1} cy={size * 0.36} rx={size * 0.12} ry={size * 0.1} fill={config.secondary} opacity={0.7} />
    </Svg>
  );
}

function CactusSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  const bodyW = size * 0.14;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Main body */}
      <Rect x={cx - bodyW / 2} y={size * 0.25} width={bodyW} height={ground - size * 0.25}
        fill={config.primary} rx={bodyW / 2} />
      {/* Left arm */}
      <Rect x={cx - bodyW / 2 - size * 0.1} y={size * 0.4} width={size * 0.1} height={bodyW * 0.8}
        fill={config.primary} rx={bodyW / 3} />
      <Rect x={cx - bodyW / 2 - size * 0.1} y={size * 0.3} width={bodyW * 0.8} height={size * 0.11}
        fill={config.primary} rx={bodyW / 3} />
      {/* Right arm */}
      <Rect x={cx + bodyW / 2} y={size * 0.5} width={size * 0.1} height={bodyW * 0.8}
        fill={config.secondary} rx={bodyW / 3} />
      <Rect x={cx + bodyW / 2} y={size * 0.38} width={bodyW * 0.8} height={size * 0.13}
        fill={config.secondary} rx={bodyW / 3} />
      {/* Highlight stripe */}
      <Line x1={cx} y1={size * 0.28} x2={cx} y2={ground - size * 0.05}
        stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
    </Svg>
  );
}

function MushroomSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Stem */}
      <Rect x={cx - size * 0.06} y={size * 0.45} width={size * 0.12} height={ground - size * 0.45}
        fill={config.stem} rx={3} />
      {/* Cap */}
      <Ellipse cx={cx} cy={size * 0.38} rx={size * 0.2} ry={size * 0.15} fill={config.primary} />
      {/* Cap top highlight */}
      <Ellipse cx={cx} cy={size * 0.32} rx={size * 0.14} ry={size * 0.08} fill={config.secondary} opacity={0.5} />
      {/* Spots */}
      <Circle cx={cx - size * 0.08} cy={size * 0.35} r={size * 0.025} fill={config.secondary} opacity={0.7} />
      <Circle cx={cx + size * 0.06} cy={size * 0.33} r={size * 0.02} fill={config.secondary} opacity={0.7} />
      <Circle cx={cx + size * 0.01} cy={size * 0.4} r={size * 0.018} fill={config.secondary} opacity={0.5} />
    </Svg>
  );
}

function CrystalSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Base stem */}
      <Line x1={cx} y1={ground} x2={cx} y2={size * 0.5} stroke={config.stem} strokeWidth={2} />
      {/* Center crystal */}
      <Path d={`M${cx},${size * 0.15} L${cx + size * 0.1},${size * 0.4} L${cx},${size * 0.52} L${cx - size * 0.1},${size * 0.4} Z`}
        fill={config.primary} opacity={0.85} />
      {/* Left crystal shard */}
      <Path d={`M${cx - size * 0.15},${size * 0.28} L${cx - size * 0.08},${size * 0.48} L${cx - size * 0.18},${size * 0.45} Z`}
        fill={config.secondary} opacity={0.7} />
      {/* Right crystal shard */}
      <Path d={`M${cx + size * 0.16},${size * 0.3} L${cx + size * 0.09},${size * 0.5} L${cx + size * 0.19},${size * 0.46} Z`}
        fill={config.secondary} opacity={0.7} />
      {/* Glow highlight */}
      <Circle cx={cx} cy={size * 0.32} r={size * 0.04} fill="white" opacity={0.4} />
    </Svg>
  );
}

// ─── Wilting & Dead ─────────────────────────────────────────────────────────

function WiltingSprite({size, cx, config}: {size: number; cx: number; config: SpriteConfig}) {
  const ground = size * 0.85;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Drooping stem */}
      <Path d={`M${cx},${ground} Q${cx},${size * 0.5} ${cx + size * 0.1},${size * 0.35}`}
        stroke="#8B7355" strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {/* Drooping head */}
      <Circle cx={cx + size * 0.14} cy={size * 0.35} r={size * 0.08}
        fill={config.primary} opacity={0.4} />
      {/* Wilted leaves */}
      <Ellipse cx={cx - size * 0.06} cy={ground - size * 0.15} rx={size * 0.08} ry={size * 0.03}
        fill="#8B7355" opacity={0.5} transform={`rotate(15 ${cx - size * 0.06} ${ground - size * 0.15})`} />
    </Svg>
  );
}

function DeadSprite({size, cx}: {size: number; cx: number}) {
  const ground = size * 0.85;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {/* Dead stick */}
      <Line x1={cx} y1={ground} x2={cx - size * 0.04} y2={size * 0.35}
        stroke="#5C4A3A" strokeWidth={2} strokeLinecap="round" />
      {/* Broken branch */}
      <Line x1={cx + size * 0.02} y1={size * 0.5} x2={cx + size * 0.1} y2={size * 0.42}
        stroke="#5C4A3A" strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}
