/**
 * ExpressionOverlay — Renders SVG facial expression enhancements on top of the mascot PNG.
 *
 * Uses the same 100x100 viewBox coordinate system as AccessoryOverlay.
 * These are ADDITIVE overlays (blush, sparkles, brows, tears) that layer on
 * the existing PNG face, not replacements.
 *
 * Anchor points (from AccessoryOverlay.tsx):
 *   Left eye center:  x=38, y=50
 *   Right eye center: x=62, y=50
 *   Mouth center:     x=50, y=56
 *   Cheeks:           x=36/64, y=59
 *   Brow area:        y=43-46 (above eye line)
 */

import React from 'react';
import {View, StyleSheet} from 'react-native';
import Svg, {G, Ellipse, Circle, Path} from 'react-native-svg';
import type {SproutlyMood} from './IdleAnimation';

export type SproutlyExpression = 'happy' | 'neutral' | 'worried' | 'sad';

/** Map garden mood to the facial expression overlay to show. */
export function moodToExpression(mood: SproutlyMood): SproutlyExpression {
  switch (mood) {
    case 'thriving':
      return 'happy';
    case 'healthy':
      return 'neutral';
    case 'parched':
      return 'worried';
    case 'wilting':
      return 'sad';
    default:
      return 'neutral';
  }
}

// ── Happy — rosy cheeks + eye sparkles ──────────────────────────────────────

function HappyExpression() {
  return (
    <G>
      {/* Rosy cheek blushes — soft pink ovals below/beside eyes */}
      <Ellipse cx="35" cy="58" rx="7" ry="4" fill="#FF6B9D" opacity={0.3} />
      <Ellipse cx="65" cy="58" rx="7" ry="4" fill="#FF6B9D" opacity={0.3} />

      {/* Eye sparkles — 4-point stars at outer corners of eyes */}
      <Path
        d="M28,47 L29,44 L30,47 L33,48 L30,49 L29,52 L28,49 L25,48 Z"
        fill="#FFD700"
        opacity={0.7}
      />
      <Path
        d="M70,47 L71,44 L72,47 L75,48 L72,49 L71,52 L70,49 L67,48 Z"
        fill="#FFD700"
        opacity={0.7}
      />

      {/* Tiny secondary sparkle dots — extra twinkle */}
      <Circle cx="23" cy="43" r="1.2" fill="#FFD700" opacity={0.45} />
      <Circle cx="77" cy="43" r="1.2" fill="#FFD700" opacity={0.45} />
    </G>
  );
}

// ── Worried — angled brows + sweat drop ─────────────────────────────────────

function WorriedExpression() {
  return (
    <G>
      {/* Worry brows — inner corners angled up (/ \) */}
      <Path
        d="M30,46 Q36,43 42,45"
        stroke="#5A3E2B"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M70,46 Q64,43 58,45"
        stroke="#5A3E2B"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />

      {/* Anime sweat drop on right temple */}
      <Path
        d="M72,43 Q73.5,39 75,43 Q73.5,47 72,43 Z"
        fill="#60A5FA"
        opacity={0.55}
      />
    </G>
  );
}

// ── Sad — droopy brows + tears ──────────────────────────────────────────────

function SadExpression() {
  return (
    <G>
      {/* Sad eyebrows — steep inward-up, outward-down droop */}
      <Path
        d="M28,44 Q34,41 44,47"
        stroke="#5A3E2B"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M72,44 Q66,41 56,47"
        stroke="#5A3E2B"
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />

      {/* Tear drop from left eye — main tear */}
      <Path
        d="M37,53 Q38.5,50 40,53 Q38.5,57 37,53 Z"
        fill="#60A5FA"
        opacity={0.6}
      />
      {/* Second smaller tear, further down */}
      <Path
        d="M38,61 Q39,59 40,61 Q39,64 38,61 Z"
        fill="#60A5FA"
        opacity={0.35}
      />

      {/* Slight blue under-eye shadow — tired look */}
      <Ellipse cx="38" cy="54" rx="5" ry="2" fill="#60A5FA" opacity={0.1} />
      <Ellipse cx="62" cy="54" rx="5" ry="2" fill="#60A5FA" opacity={0.1} />
    </G>
  );
}

// ── Main component ──────────────────────────────────────────────────────────

interface ExpressionOverlayProps {
  expression: SproutlyExpression;
  mascotSize: number;
}

export function ExpressionOverlay({expression, mascotSize}: ExpressionOverlayProps) {
  if (expression === 'neutral') return null;

  return (
    <View
      style={[StyleSheet.absoluteFill, {overflow: 'visible'}]}
      pointerEvents="none">
      <Svg
        viewBox="0 0 100 100"
        width={mascotSize}
        height={mascotSize}
        style={{position: 'absolute', top: 0, left: 0, overflow: 'visible'}}>
        {expression === 'happy' && <HappyExpression />}
        {expression === 'worried' && <WorriedExpression />}
        {expression === 'sad' && <SadExpression />}
      </Svg>
    </View>
  );
}
