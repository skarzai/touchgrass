/**
 * SVG Mascot — TouchGrass character rebuilt as vector art.
 *
 * The mascot is drawn in a 200×300 viewBox. Every accessory shares
 * this same coordinate space so layering just works (dress-up doll pattern).
 *
 * Animations: idle bob, breathing, eye blinking, leaf sway.
 */

import React, {useEffect, useState} from 'react';
import Svg, {
  G,
  Ellipse,
  Circle,
  Path,
  Line,
  Defs,
  RadialGradient,
  Stop,
  LinearGradient as SvgLG,
  Rect,
} from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import type {BrainState} from '../../db/models';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SVGMascotProps {
  size?: number;
  brainState?: BrainState;
  /** Accessory IDs keyed by slot name */
  accessories?: Record<string, string | null>;
  /** Disable animations (for thumbnails) */
  static?: boolean;
}

// ─── State-based expressions ─────────────────────────────────────────────────

const EXPRESSIONS: Record<BrainState, {mouthPath: string; eyeScale: number; blushOpacity: number}> = {
  healthy: {
    // Big happy smile (open mouth)
    mouthPath: 'M88,148 Q100,164 112,148 Q100,158 88,148 Z',
    eyeScale: 1,
    blushOpacity: 0.3,
  },
  okay: {
    // Slight smile
    mouthPath: 'M90,148 Q100,158 110,148',
    eyeScale: 1,
    blushOpacity: 0.15,
  },
  degraded: {
    // Flat/worried mouth
    mouthPath: 'M90,152 Q100,150 110,152',
    eyeScale: 0.9,
    blushOpacity: 0,
  },
  rotted: {
    // Frown
    mouthPath: 'M90,156 Q100,148 110,156',
    eyeScale: 0.85,
    blushOpacity: 0,
  },
};

// ─── Component ───────────────────────────────────────────────────────────────

export function SVGMascot({
  size = 200,
  brainState = 'healthy',
  accessories = {},
  static: isStatic = false,
}: SVGMascotProps) {
  const expression = EXPRESSIONS[brainState];

  // ── Animation values ──────────────────────────────────────────────────────
  const bobY = useSharedValue(0);
  const breathScale = useSharedValue(1);
  const [isBlinking, setIsBlinking] = useState(false);
  const leafSway = useSharedValue(0);

  useEffect(() => {
    if (isStatic) return;

    // Gentle bob
    bobY.value = withRepeat(
      withSequence(
        withTiming(-4, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
        withTiming(4, {duration: 1500, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );

    // Breathing
    breathScale.value = withRepeat(
      withSequence(
        withTiming(1.02, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
        withTiming(0.98, {duration: 2000, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );

    // Leaf sway
    leafSway.value = withRepeat(
      withSequence(
        withTiming(1, {duration: 1200, easing: Easing.inOut(Easing.ease)}),
        withTiming(-1, {duration: 1200, easing: Easing.inOut(Easing.ease)}),
      ),
      -1,
      true,
    );

    // Blink timer
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 150);
    }, 3000 + Math.random() * 2000);

    return () => clearInterval(blinkInterval);
  }, [isStatic, bobY, breathScale, leafSway]);

  const animatedBob = useAnimatedStyle(() => ({
    transform: [{translateY: bobY.value}],
  }));

  const animatedBreath = useAnimatedStyle(() => ({
    transform: [{scale: breathScale.value}],
  }));

  // Pupil position based on brain state
  const pupilOffsetX = brainState === 'healthy' ? 2 : brainState === 'rotted' ? -1 : 0;
  const pupilOffsetY = brainState === 'healthy' ? -2 : brainState === 'rotted' ? 2 : 0;

  const eyeRY = isBlinking ? 2 : 16;

  return (
    <Animated.View style={[{width: size, height: size * 1.5}, isStatic ? {} : animatedBob]}>
      <Animated.View style={[{flex: 1}, isStatic ? {} : animatedBreath]}>
        <Svg viewBox="0 0 200 300" width={size} height={size * 1.5}>
          <Defs>
            {/* Head gradient */}
            <RadialGradient id="headGrad" cx="50%" cy="40%" rx="55%" ry="55%">
              <Stop offset="0%" stopColor="#5CE08C" />
              <Stop offset="70%" stopColor="#34C76E" />
              <Stop offset="100%" stopColor="#25A85A" />
            </RadialGradient>
            {/* Body gradient */}
            <SvgLG id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#34C76E" />
              <Stop offset="100%" stopColor="#1E8A4A" />
            </SvgLG>
            {/* Grass gradient */}
            <SvgLG id="grassGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#28B060" />
              <Stop offset="100%" stopColor="#1A7A3E" />
            </SvgLG>
            {/* Eye shine */}
            <RadialGradient id="eyeShine" cx="40%" cy="35%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#F0F0F0" />
            </RadialGradient>
          </Defs>

          {/* ─── BASE GRASS / GROUND ─────────────────────────────── */}
          <G>
            {/* Left grass tuft */}
            <Path
              d="M52,268 Q48,245 58,238 Q55,250 62,258 Q58,248 66,240 Q62,255 60,268 Z"
              fill="url(#grassGrad)"
            />
            {/* Center-left grass */}
            <Path
              d="M70,268 Q68,240 76,230 Q73,248 80,252 Q76,242 84,232 Q80,252 78,268 Z"
              fill="url(#grassGrad)"
            />
            {/* Center-right grass */}
            <Path
              d="M110,268 Q112,240 120,232 Q116,248 124,252 Q118,242 126,234 Q122,252 120,268 Z"
              fill="url(#grassGrad)"
            />
            {/* Right grass tuft */}
            <Path
              d="M135,268 Q138,248 142,240 Q138,252 146,258 Q142,245 148,238 Q145,255 140,268 Z"
              fill="url(#grassGrad)"
            />
            {/* Ground line */}
            <Ellipse cx="100" cy="270" rx="55" ry="6" fill="#1A7A3E" opacity={0.5} />
          </G>

          {/* ─── BODY / STEM ─────────────────────────────────────── */}
          <Path
            d="M82,165 Q78,190 76,220 Q74,245 82,260 Q90,268 110,268 Q118,260 120,245 Q122,220 118,190 Q116,165 100,160 Q86,160 82,165 Z"
            fill="url(#bodyGrad)"
          />
          {/* Body highlight */}
          <Path
            d="M90,170 Q88,195 88,220 Q88,238 92,250 Q96,254 100,252 Q98,240 98,220 Q98,195 96,170 Z"
            fill="#5CE08C"
            opacity={0.3}
          />

          {/* ─── LEFT ARM (leaf) ──────────────────────────────────── */}
          <Path
            d="M78,185 Q60,178 48,172 Q42,170 40,175 Q42,182 52,186 Q62,190 76,192 Z"
            fill="#34C76E"
          />
          <Path
            d="M76,187 Q62,182 50,178 Q58,184 68,188 Z"
            fill="#5CE08C"
            opacity={0.4}
          />

          {/* ─── RIGHT ARM (leaf) ────────────────────────────────── */}
          <Path
            d="M122,185 Q140,178 152,172 Q158,170 160,175 Q158,182 148,186 Q138,190 124,192 Z"
            fill="#34C76E"
          />
          <Path
            d="M124,187 Q138,182 150,178 Q142,184 132,188 Z"
            fill="#5CE08C"
            opacity={0.4}
          />

          {/* ─── HEAD ────────────────────────────────────────────── */}
          <Ellipse
            cx="100"
            cy="110"
            rx="56"
            ry="60"
            fill="url(#headGrad)"
          />
          {/* Head highlight (left) */}
          <Ellipse
            cx="78"
            cy="95"
            rx="18"
            ry="22"
            fill="#6EF0A0"
            opacity={0.25}
          />

          {/* ─── EYES ────────────────────────────────────────────── */}
          {/* Left eye white */}
          <Ellipse
            cx="80"
            cy="105"
            rx="17"
            ry={eyeRY}
            fill="url(#eyeShine)"
          />
          {/* Right eye white */}
          <Ellipse
            cx="120"
            cy="105"
            rx="17"
            ry={eyeRY}
            fill="url(#eyeShine)"
          />

          {!isBlinking && (
            <G>
              {/* Left pupil */}
              <Circle
                cx={80 + pupilOffsetX}
                cy={105 + pupilOffsetY}
                r={8}
                fill="#1A5A30"
              />
              {/* Left pupil shine */}
              <Circle cx={76 + pupilOffsetX} cy={101 + pupilOffsetY} r={3} fill="#FFFFFF" />
              <Circle cx={84 + pupilOffsetX} cy={108 + pupilOffsetY} r={1.5} fill="#FFFFFF" opacity={0.6} />

              {/* Right pupil */}
              <Circle
                cx={120 + pupilOffsetX}
                cy={105 + pupilOffsetY}
                r={8}
                fill="#1A5A30"
              />
              {/* Right pupil shine */}
              <Circle cx={116 + pupilOffsetX} cy={101 + pupilOffsetY} r={3} fill="#FFFFFF" />
              <Circle cx={124 + pupilOffsetX} cy={108 + pupilOffsetY} r={1.5} fill="#FFFFFF" opacity={0.6} />
            </G>
          )}

          {/* ─── BLUSH ───────────────────────────────────────────── */}
          {expression.blushOpacity > 0 && (
            <G>
              <Ellipse cx="62" cy="122" rx="10" ry="6" fill="#FF9999" opacity={expression.blushOpacity} />
              <Ellipse cx="138" cy="122" rx="10" ry="6" fill="#FF9999" opacity={expression.blushOpacity} />
            </G>
          )}

          {/* ─── MOUTH ───────────────────────────────────────────── */}
          <Path
            d={expression.mouthPath}
            fill={brainState === 'healthy' ? '#E85A6B' : 'none'}
            stroke={brainState === 'healthy' ? '#D14455' : '#1A5A30'}
            strokeWidth={brainState === 'healthy' ? 0.5 : 2}
            strokeLinecap="round"
          />
          {/* Tongue for happy state */}
          {brainState === 'healthy' && (
            <Ellipse cx="100" cy="155" rx="6" ry="4" fill="#FF8899" />
          )}

          {/* ─── HEAD SPROUTS ────────────────────────────────────── */}
          <G>
            {/* Center sprout */}
            <Path
              d="M100,52 Q98,42 96,35 Q100,30 104,35 Q102,42 100,52 Z"
              fill="#34C76E"
            />
            <Circle cx="100" cy="32" r="3" fill="#5CE08C" />

            {/* Left sprout */}
            <Path
              d="M82,58 Q76,48 72,42 Q78,40 82,46 Q84,52 82,58 Z"
              fill="#34C76E"
            />
            <Circle cx="74" cy="40" r="2.5" fill="#5CE08C" />

            {/* Right sprout */}
            <Path
              d="M118,58 Q124,48 128,42 Q122,40 118,46 Q116,52 118,58 Z"
              fill="#34C76E"
            />
            <Circle cx="126" cy="40" r="2.5" fill="#5CE08C" />
          </G>

          {/* ─── SHINE LINES ─────────────────────────────────────── */}
          <G opacity={0.6}>
            <Line x1="62" y1="60" x2="52" y2="50" stroke="#7DF5B5" strokeWidth="2.5" strokeLinecap="round" />
            <Line x1="50" y1="78" x2="38" y2="72" stroke="#7DF5B5" strokeWidth="2" strokeLinecap="round" />
            <Line x1="138" y1="60" x2="148" y2="50" stroke="#7DF5B5" strokeWidth="2.5" strokeLinecap="round" />
            <Line x1="150" y1="78" x2="162" y2="72" stroke="#7DF5B5" strokeWidth="2" strokeLinecap="round" />
            <Line x1="100" y1="46" x2="100" y2="24" stroke="#7DF5B5" strokeWidth="2" strokeLinecap="round" opacity={0} />
          </G>

          {/* ─── ACCESSORY LAYERS ────────────────────────────────── */}
          {/* Hat slot — rendered on top of head */}
          {accessories.hat && renderAccessory(accessories.hat, 'hat')}

          {/* Face slot — rendered over eyes area */}
          {accessories.face && renderAccessory(accessories.face, 'face')}

          {/* Neck slot — rendered at neck/chest */}
          {accessories.neck && renderAccessory(accessories.neck, 'neck')}

          {/* Effect slot — rendered around character */}
          {accessories.effect && renderAccessory(accessories.effect, 'effect')}
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Accessory Renderer ──────────────────────────────────────────────────────

function renderAccessory(id: string, _slot: string): React.ReactElement | null {
  const renderer = ACCESSORY_SVG[id];
  if (!renderer) return null;
  return <G key={id}>{renderer()}</G>;
}

// ─── SVG Accessory Definitions ──────────────────────────────────────────────
// Each accessory is drawn in the same 200×300 viewBox as the mascot.

const ACCESSORY_SVG: Record<string, () => React.ReactElement> = {
  // ── HATS ──────────────────────────────────────────────────────────

  'hat-cap': () => (
    <G>
      {/* Cap dome */}
      <Path
        d="M58,72 Q60,48 100,42 Q140,48 142,72 Q120,66 100,64 Q80,66 58,72 Z"
        fill="#3B82F6"
      />
      {/* Cap brim */}
      <Path
        d="M50,74 Q55,68 100,64 Q145,68 150,74 Q155,80 148,82 Q120,74 100,72 Q80,74 52,82 Q45,80 50,74 Z"
        fill="#2563EB"
      />
      {/* Cap button on top */}
      <Circle cx="100" cy="44" r="4" fill="#1D4ED8" />
      {/* Cap highlight */}
      <Path
        d="M70,58 Q80,50 100,48 Q90,52 75,60 Z"
        fill="#60A5FA"
        opacity={0.5}
      />
    </G>
  ),

  'hat-tophat': () => (
    <G>
      {/* Hat brim */}
      <Ellipse cx="100" cy="62" rx="48" ry="10" fill="#1A1A2E" />
      {/* Hat body */}
      <Rect x="68" y="16" width="64" height="48" rx="6" fill="#2A2A40" />
      {/* Hat band */}
      <Rect x="68" y="52" width="64" height="8" fill="#C084FC" />
      {/* Hat top highlight */}
      <Path d="M74,20 Q100,14 126,20 L124,18 Q100,12 76,18 Z" fill="#4A4A6A" opacity={0.6} />
      {/* Hat body highlight */}
      <Rect x="74" y="22" width="12" height="32" rx="4" fill="#3A3A54" opacity={0.4} />
    </G>
  ),

  'hat-crown': () => (
    <G>
      {/* Crown base */}
      <Path
        d="M62,70 L62,46 L74,58 L88,38 L100,54 L112,38 L126,58 L138,46 L138,70 Z"
        fill="#FBBF24"
      />
      {/* Crown base band */}
      <Rect x="62" y="64" width="76" height="10" rx="2" fill="#F59E0B" />
      {/* Crown jewels */}
      <Circle cx="100" cy="46" r="4" fill="#EF4444" />
      <Circle cx="78" cy="56" r="3" fill="#3B82F6" />
      <Circle cx="122" cy="56" r="3" fill="#10B981" />
      {/* Crown highlight */}
      <Path d="M68,52 L74,58 L80,48 Q74,52 68,52 Z" fill="#FDE68A" opacity={0.5} />
    </G>
  ),

  'hat-grad': () => (
    <G>
      {/* Mortarboard top */}
      <Path
        d="M48,56 L100,40 L152,56 L100,68 Z"
        fill="#1A1A2E"
      />
      {/* Cap base */}
      <Ellipse cx="100" cy="64" rx="38" ry="12" fill="#2A2A40" />
      {/* Tassel string */}
      <Line x1="100" y1="54" x2="138" y2="54" stroke="#FBBF24" strokeWidth="2" />
      <Path d="M136,54 Q140,58 138,68 Q142,72 136,74 Q132,70 134,66 Q132,60 136,54 Z" fill="#FBBF24" />
      {/* Button */}
      <Circle cx="100" cy="54" r="3" fill="#FBBF24" />
    </G>
  ),

  'hat-cowboy': () => (
    <G>
      {/* Brim */}
      <Path
        d="M32,76 Q40,64 70,60 Q100,58 130,60 Q160,64 168,76 Q160,82 130,78 Q100,76 70,78 Q40,82 32,76 Z"
        fill="#D2A679"
      />
      {/* Crown */}
      <Path
        d="M64,62 Q66,32 80,28 Q90,24 100,28 Q110,24 120,28 Q134,32 136,62 Q120,58 100,56 Q80,58 64,62 Z"
        fill="#C49A6C"
      />
      {/* Band */}
      <Path
        d="M66,58 Q100,52 134,58 Q134,64 66,64 Z"
        fill="#8B6914"
      />
      {/* Highlight */}
      <Path d="M72,38 Q80,30 96,28 Q84,32 76,42 Z" fill="#E0BC94" opacity={0.5} />
    </G>
  ),

  'hat-bow': () => (
    <G transform="translate(118, 55)">
      {/* Left loop */}
      <Path
        d="M0,0 Q-16,-8 -18,0 Q-16,8 0,0 Z"
        fill="#F472B6"
      />
      {/* Right loop */}
      <Path
        d="M0,0 Q16,-8 18,0 Q16,8 0,0 Z"
        fill="#EC4899"
      />
      {/* Center knot */}
      <Circle cx="0" cy="0" r="4" fill="#DB2777" />
      {/* Ribbons */}
      <Path d="M-2,4 Q-6,16 -10,20" stroke="#F472B6" strokeWidth="3" fill="none" strokeLinecap="round" />
      <Path d="M2,4 Q6,16 10,20" stroke="#EC4899" strokeWidth="3" fill="none" strokeLinecap="round" />
    </G>
  ),

  'hat-helmet': () => (
    <G>
      {/* Helmet dome */}
      <Path
        d="M56,78 Q56,36 100,30 Q144,36 144,78 Q130,72 100,70 Q70,72 56,78 Z"
        fill="#6B7A45"
      />
      {/* Helmet brim */}
      <Path
        d="M52,78 Q100,68 148,78 Q148,84 52,84 Z"
        fill="#5A6938"
      />
      {/* Camo patches */}
      <Ellipse cx="82" cy="52" rx="10" ry="8" fill="#7D8E52" opacity={0.6} />
      <Ellipse cx="118" cy="56" rx="8" ry="6" fill="#5A6938" opacity={0.5} />
      <Ellipse cx="100" cy="44" rx="12" ry="6" fill="#8FA060" opacity={0.4} />
    </G>
  ),

  'hat-party': () => (
    <G>
      {/* Cone */}
      <Path
        d="M80,72 L100,18 L120,72 Z"
        fill="#8B5CF6"
      />
      {/* Stripes */}
      <Path d="M86,58 L96,28 L100,28 L90,58 Z" fill="#FBBF24" opacity={0.7} />
      <Path d="M94,44 L100,24 L104,28 L98,48 Z" fill="#EC4899" opacity={0.6} />
      {/* Pompom */}
      <Circle cx="100" cy="16" r="6" fill="#EF4444" />
      <Circle cx="97" cy="14" r="2" fill="#FCA5A5" opacity={0.6} />
      {/* Elastic band */}
      <Path d="M80,72 Q70,80 64,84" stroke="#8B5CF6" strokeWidth="1.5" fill="none" />
      <Path d="M120,72 Q130,80 136,84" stroke="#8B5CF6" strokeWidth="1.5" fill="none" />
    </G>
  ),

  // ── GLASSES / FACE ────────────────────────────────────────────────

  'face-sunglasses': () => (
    <G>
      {/* Left lens */}
      <Ellipse cx="80" cy="105" rx="20" ry="16" fill="#1A1A2E" opacity={0.85} />
      <Ellipse cx="80" cy="105" rx="20" ry="16" fill="none" stroke="#333" strokeWidth="2" />
      {/* Right lens */}
      <Ellipse cx="120" cy="105" rx="20" ry="16" fill="#1A1A2E" opacity={0.85} />
      <Ellipse cx="120" cy="105" rx="20" ry="16" fill="none" stroke="#333" strokeWidth="2" />
      {/* Bridge */}
      <Path d="M98,105 Q100,100 102,105" stroke="#333" strokeWidth="2.5" fill="none" />
      {/* Temple arms */}
      <Line x1="60" y1="100" x2="48" y2="96" stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
      <Line x1="140" y1="100" x2="152" y2="96" stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
      {/* Lens shine */}
      <Path d="M70,96 Q76,94 82,96" stroke="#FFFFFF" strokeWidth="1.5" fill="none" opacity={0.3} />
      <Path d="M110,96 Q116,94 122,96" stroke="#FFFFFF" strokeWidth="1.5" fill="none" opacity={0.3} />
    </G>
  ),

  'face-nerd': () => (
    <G>
      {/* Left lens (round) */}
      <Circle cx="80" cy="105" r="18" fill="none" stroke="#4A3728" strokeWidth="3" />
      <Circle cx="80" cy="105" r="18" fill="#FFFFFF" opacity={0.08} />
      {/* Right lens (round) */}
      <Circle cx="120" cy="105" r="18" fill="none" stroke="#4A3728" strokeWidth="3" />
      <Circle cx="120" cy="105" r="18" fill="#FFFFFF" opacity={0.08} />
      {/* Bridge */}
      <Path d="M98,105 Q100,98 102,105" stroke="#4A3728" strokeWidth="3" fill="none" />
      {/* Temple arms */}
      <Line x1="62" y1="100" x2="48" y2="94" stroke="#4A3728" strokeWidth="2.5" strokeLinecap="round" />
      <Line x1="138" y1="100" x2="152" y2="94" stroke="#4A3728" strokeWidth="2.5" strokeLinecap="round" />
      {/* Tape on bridge (classic nerd) */}
      <Rect x="96" y="100" width="8" height="6" rx="1" fill="#E5E5E5" opacity={0.7} />
    </G>
  ),

  'face-monocle': () => (
    <G>
      {/* Monocle lens */}
      <Circle cx="120" cy="105" r="18" fill="none" stroke="#DAA520" strokeWidth="2.5" />
      <Circle cx="120" cy="105" r="18" fill="#FFFFFF" opacity={0.06} />
      {/* Chain */}
      <Path
        d="M120,123 Q125,140 120,155 Q118,165 112,175"
        stroke="#DAA520"
        strokeWidth="1.5"
        fill="none"
        strokeDasharray="3,3"
      />
      {/* Lens shine */}
      <Path d="M112,98 Q118,94 126,98" stroke="#FFFFFF" strokeWidth="1" fill="none" opacity={0.3} />
    </G>
  ),

  'face-mask': () => (
    <G>
      {/* Mask body */}
      <Path
        d="M60,108 Q60,100 80,98 Q100,96 120,98 Q140,100 140,108 Q140,130 120,138 Q100,142 80,138 Q60,130 60,108 Z"
        fill="#87CEEB"
        opacity={0.9}
      />
      {/* Mask folds */}
      <Line x1="64" y1="114" x2="136" y2="114" stroke="#6BB8D6" strokeWidth="1" />
      <Line x1="66" y1="122" x2="134" y2="122" stroke="#6BB8D6" strokeWidth="1" />
      <Line x1="68" y1="130" x2="132" y2="130" stroke="#6BB8D6" strokeWidth="1" />
      {/* Ear loops */}
      <Path d="M60,106 Q50,106 48,112" stroke="#87CEEB" strokeWidth="2" fill="none" />
      <Path d="M140,106 Q150,106 152,112" stroke="#87CEEB" strokeWidth="2" fill="none" />
    </G>
  ),

  // ── JEWELRY / NECK ────────────────────────────────────────────────

  'neck-star': () => (
    <G transform="translate(100, 195)">
      <Path
        d="M0,-14 L4,-5 L14,-5 L6,2 L9,12 L0,6 L-9,12 L-6,2 L-14,-5 L-4,-5 Z"
        fill="#FBBF24"
      />
      <Path
        d="M0,-10 L2,-4 L8,-4 L3,0 L5,7 L0,3 L-5,7 L-3,0 L-8,-4 L-2,-4 Z"
        fill="#FDE68A"
        opacity={0.5}
      />
    </G>
  ),

  'neck-medal': () => (
    <G>
      {/* Ribbon */}
      <Path
        d="M88,165 L92,195 L100,188 L108,195 L112,165"
        fill="#3B82F6"
      />
      <Path
        d="M90,165 L94,195 L100,190 L106,195 L110,165"
        fill="#60A5FA"
        opacity={0.5}
      />
      {/* Medal disc */}
      <Circle cx="100" cy="205" r="14" fill="#FBBF24" />
      <Circle cx="100" cy="205" r="10" fill="#F59E0B" />
      {/* Star on medal */}
      <Path
        d="M100,197 L102,202 L107,202 L103,206 L105,211 L100,208 L95,211 L97,206 L93,202 L98,202 Z"
        fill="#FBBF24"
      />
    </G>
  ),

  'neck-diamond': () => (
    <G>
      {/* Chain */}
      <Path
        d="M70,165 Q72,172 80,176 Q90,180 100,182 Q110,180 120,176 Q128,172 130,165"
        stroke="#C0C0C0"
        strokeWidth="2"
        fill="none"
      />
      {/* Diamond */}
      <Path
        d="M92,182 L100,170 L108,182 L100,198 Z"
        fill="#7DD3FC"
      />
      <Path
        d="M92,182 L100,170 L100,198 Z"
        fill="#38BDF8"
      />
      <Path
        d="M96,176 L100,172 L104,176 L100,174 Z"
        fill="#FFFFFF"
        opacity={0.6}
      />
    </G>
  ),

  'neck-trophy': () => (
    <G transform="translate(100, 200)">
      {/* Cup */}
      <Path
        d="M-14,-16 L-12,0 Q-10,8 0,10 Q10,8 12,0 L14,-16 Z"
        fill="#FBBF24"
      />
      {/* Handles */}
      <Path d="M-14,-12 Q-22,-8 -20,0 Q-18,6 -12,4" stroke="#F59E0B" strokeWidth="2.5" fill="none" />
      <Path d="M14,-12 Q22,-8 20,0 Q18,6 12,4" stroke="#F59E0B" strokeWidth="2.5" fill="none" />
      {/* Base */}
      <Rect x="-4" y="10" width="8" height="6" fill="#D4A017" />
      <Rect x="-10" y="16" width="20" height="4" rx="2" fill="#C49612" />
      {/* Shine */}
      <Path d="M-8,-12 Q-4,-14 0,-12 L-2,-4 Q-6,-2 -8,-6 Z" fill="#FDE68A" opacity={0.4} />
    </G>
  ),

  'neck-heart': () => (
    <G>
      {/* Chain */}
      <Path
        d="M72,165 Q80,175 90,180 Q95,182 100,184 Q105,182 110,180 Q120,175 128,165"
        stroke="#F9A8D4"
        strokeWidth="1.5"
        fill="none"
      />
      {/* Heart */}
      <Path
        d="M100,198 Q92,190 86,184 Q80,178 86,172 Q92,168 100,176 Q108,168 114,172 Q120,178 114,184 Q108,190 100,198 Z"
        fill="#EF4444"
      />
      <Path
        d="M94,176 Q90,178 90,182 Q92,180 94,176 Z"
        fill="#FCA5A5"
        opacity={0.6}
      />
    </G>
  ),

  // ── EFFECTS ───────────────────────────────────────────────────────

  'effect-sparkle': () => (
    <G>
      {/* Top-right sparkle */}
      <Path d="M155,60 L158,52 L161,60 L169,63 L161,66 L158,74 L155,66 L147,63 Z" fill="#FBBF24" />
      {/* Top-left sparkle */}
      <Path d="M40,50 L42,44 L44,50 L50,52 L44,54 L42,60 L40,54 L34,52 Z" fill="#FBBF24" opacity={0.7} />
      {/* Small sparkle */}
      <Path d="M158,120 L159,116 L160,120 L164,121 L160,122 L159,126 L158,122 L154,121 Z" fill="#FDE68A" opacity={0.6} />
      <Path d="M36,110 L37,107 L38,110 L41,111 L38,112 L37,115 L36,112 L33,111 Z" fill="#FDE68A" opacity={0.5} />
    </G>
  ),

  'effect-fire': () => (
    <G>
      {/* Left fire */}
      <Path
        d="M38,100 Q32,80 40,68 Q36,82 44,76 Q40,88 46,82 Q42,96 38,100 Z"
        fill="#EF4444"
        opacity={0.8}
      />
      <Path
        d="M40,96 Q36,84 42,74 Q38,86 44,80 Q42,92 40,96 Z"
        fill="#FBBF24"
        opacity={0.7}
      />
      {/* Right fire */}
      <Path
        d="M162,100 Q168,80 160,68 Q164,82 156,76 Q160,88 154,82 Q158,96 162,100 Z"
        fill="#EF4444"
        opacity={0.8}
      />
      <Path
        d="M160,96 Q164,84 158,74 Q162,86 156,80 Q158,92 160,96 Z"
        fill="#FBBF24"
        opacity={0.7}
      />
    </G>
  ),

  'effect-rainbow': () => (
    <G opacity={0.4}>
      <Path d="M30,140 Q30,40 100,20 Q170,40 170,140" stroke="#EF4444" strokeWidth="3" fill="none" />
      <Path d="M34,140 Q34,46 100,26 Q166,46 166,140" stroke="#FBBF24" strokeWidth="3" fill="none" />
      <Path d="M38,140 Q38,52 100,32 Q162,52 162,140" stroke="#34D399" strokeWidth="3" fill="none" />
      <Path d="M42,140 Q42,58 100,38 Q158,58 158,140" stroke="#3B82F6" strokeWidth="3" fill="none" />
      <Path d="M46,140 Q46,64 100,44 Q154,64 154,140" stroke="#8B5CF6" strokeWidth="3" fill="none" />
    </G>
  ),

  'effect-stars': () => (
    <G>
      <Path d="M40,60 L42,54 L44,60 L50,62 L44,64 L42,70 L40,64 L34,62 Z" fill="#FBBF24" />
      <Path d="M155,80 L157,74 L159,80 L165,82 L159,84 L157,90 L155,84 L149,82 Z" fill="#FBBF24" opacity={0.8} />
      <Path d="M30,130 L31,126 L32,130 L36,131 L32,132 L31,136 L30,132 L26,131 Z" fill="#FDE68A" opacity={0.6} />
      <Path d="M168,50 L169,47 L170,50 L173,51 L170,52 L169,55 L168,52 L165,51 Z" fill="#FDE68A" opacity={0.7} />
      <Circle cx="46" cy="90" r="2" fill="#FBBF24" opacity={0.5} />
      <Circle cx="160" cy="120" r="2" fill="#FBBF24" opacity={0.4} />
    </G>
  ),

  'effect-lightning': () => (
    <G>
      {/* Right bolt */}
      <Path
        d="M152,50 L142,80 L150,78 L138,110 L156,72 L148,74 Z"
        fill="#FBBF24"
      />
      {/* Left small bolt */}
      <Path
        d="M48,70 L42,90 L46,88 L38,108 L50,84 L46,86 Z"
        fill="#FDE68A"
        opacity={0.7}
      />
    </G>
  ),

  'effect-leaf': () => (
    <G>
      {/* Floating leaf top-right */}
      <Path
        d="M152,55 Q160,48 168,55 Q160,62 152,55 Z"
        fill="#34D399"
      />
      <Line x1="152" y1="55" x2="168" y2="55" stroke="#25A85A" strokeWidth="0.8" />
      {/* Floating leaf left */}
      <G transform="translate(35, 90) rotate(-30)">
        <Path
          d="M0,0 Q6,-6 12,0 Q6,6 0,0 Z"
          fill="#6EE7B7"
        />
        <Line x1="0" y1="0" x2="12" y2="0" stroke="#34D399" strokeWidth="0.8" />
      </G>
      {/* Small leaf bottom-right */}
      <G transform="translate(158, 130) rotate(20)">
        <Path
          d="M0,0 Q4,-4 8,0 Q4,4 0,0 Z"
          fill="#34D399"
          opacity={0.7}
        />
      </G>
    </G>
  ),
};
