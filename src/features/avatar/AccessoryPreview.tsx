/**
 * AccessoryPreview — Renders a small SVG thumbnail of an accessory for the customization grid.
 */
import React from 'react';
import {View} from 'react-native';
import Svg, {G, Defs, LinearGradient as SvgLG, Stop} from 'react-native-svg';
import {ACCESSORIES_SVG} from './AccessoryOverlay';

interface AccessoryPreviewProps {
  accessoryId: string;
  size?: number;
}

// Per-slot viewBox offsets to center each accessory type nicely in the preview
const SLOT_VIEWBOX: Record<string, string> = {
  hat: '10 0 80 45',      // hats sit in upper area
  face: '15 20 70 40',    // glasses/face at eye line
  neck: '10 40 80 45',    // neck/jewelry in lower area
  effect: '0 0 100 100',  // effects use full area
};

function getSlotFromId(id: string): string {
  if (id.startsWith('hat-')) return 'hat';
  if (id.startsWith('face-')) return 'face';
  if (id.startsWith('neck-')) return 'neck';
  if (id.startsWith('effect-')) return 'effect';
  return 'effect';
}

export function AccessoryPreview({accessoryId, size = 48}: AccessoryPreviewProps) {
  const renderFn = ACCESSORIES_SVG[accessoryId];
  if (!renderFn) return null;

  const slot = getSlotFromId(accessoryId);
  const viewBox = SLOT_VIEWBOX[slot] || '0 0 100 100';

  return (
    <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
      <Svg
        viewBox={viewBox}
        width={size}
        height={size}
        style={{overflow: 'visible'}}>
        <Defs>
          <SvgLG id="gold" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#FFD700" />
            <Stop offset="100%" stopColor="#DAA520" />
          </SvgLG>
        </Defs>
        <G>{renderFn()}</G>
      </Svg>
    </View>
  );
}
