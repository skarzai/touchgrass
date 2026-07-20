import React, {useCallback} from 'react';
import {View, Pressable, StyleSheet, type GestureResponderEvent} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {useTheme} from '../../../shared/theme/ThemeContext';
import type {GardenGridState} from '../gardenGridState';
import {
  getTileDimensions,
  getGridDimensions,
  getDepthOrder,
  isoToScreen,
} from '../isometric/isoConstants';
import {type TileType} from '../isometric/IsoTile';
import {IsoGroundPlate} from '../isometric/IsoGroundPlate';
import {IsometricPlot} from './GardenPlot';

interface GardenGridProps {
  gridState: GardenGridState;
  onPlotPress: (row: number, col: number) => void;
  onPlotLongPress?: (row: number, col: number) => void;
  zoomRef?: React.RefObject<number>;
}

export function GardenGridView({gridState, onPlotPress, onPlotLongPress, zoomRef}: GardenGridProps) {
  const { theme: tc } = useTheme();
  const {gridSize, plots} = gridState;
  const {tileWidth, tileHeight} = getTileDimensions(gridSize);
  const {width: gridWidth, height: gridHeight, plantOverhang} = getGridDimensions(gridSize, tileWidth, tileHeight);
  const depthOrder = getDepthOrder(gridSize);

  // Sprite-area layout values (must match IsometricPlot)
  const spriteHeight = tileHeight * 1.5;
  const spriteOverlap = Math.round(tileHeight * 0.45);

  // ── Diamond hit-test: find which tile contains a local touch point ──
  const findTileAt = useCallback(
    (localX: number, localY: number): {row: number; col: number} | null => {
      let bestTile: {row: number; col: number} | null = null;
      let bestDist = Infinity;

      for (let r = 0; r < gridSize; r++) {
        for (let c = 0; c < gridSize; c++) {
          const {x, y} = isoToScreen(r, c, gridSize, tileWidth, tileHeight);

          // Diamond face center in the container's coordinate space
          const cx = x + tileWidth / 2;
          const cy = y + plantOverhang + (spriteHeight - spriteOverlap) + tileHeight / 2;

          // Normalised diamond distance: ≤1 means inside the diamond
          const dx = Math.abs(localX - cx) / (tileWidth / 2);
          const dy = Math.abs(localY - cy) / (tileHeight / 2);
          const dist = dx + dy;

          if (dist <= 1.15 && dist < bestDist) {
            bestDist = dist;
            bestTile = {row: r, col: c};
          }
        }
      }

      return bestTile;
    },
    [gridSize, tileWidth, tileHeight, plantOverhang, spriteHeight, spriteOverlap],
  );

  // ── Tap handler ─────────────────────────────────────────────────────
  // Pressable gives locationX/Y in the view's own coordinate space.
  // On iOS, UIKit automatically applies the inverse zoom transform,
  // so these coords are already "unzoomed" content coordinates.
  // We keep zoomRef as a safety net — if iOS doesn't invert properly,
  // dividing by zoom corrects it.
  const handlePress = useCallback(
    (e: GestureResponderEvent) => {
      let {locationX, locationY} = e.nativeEvent;

      // Safety: if zoom > 1 and coords seem to be in screen-space
      // (some RN versions don't invert the zoom), divide by zoom.
      const zoom = zoomRef?.current ?? 1;
      if (zoom !== 1) {
        locationX /= zoom;
        locationY /= zoom;
      }

      const tile = findTileAt(locationX, locationY);
      if (tile) {
        ReactNativeHapticFeedback.trigger('impactLight', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
        onPlotPress(tile.row, tile.col);
      }
    },
    [findTileAt, onPlotPress, zoomRef],
  );

  // ── Long-press handler ──────────────────────────────────────────────
  const handleLongPress = useCallback(
    (e: GestureResponderEvent) => {
      if (!onPlotLongPress) return;
      let {locationX, locationY} = e.nativeEvent;

      const zoom = zoomRef?.current ?? 1;
      if (zoom !== 1) {
        locationX /= zoom;
        locationY /= zoom;
      }

      const tile = findTileAt(locationX, locationY);
      if (tile) {
        ReactNativeHapticFeedback.trigger('impactMedium', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
        onPlotLongPress(tile.row, tile.col);
      }
    },
    [findTileAt, onPlotLongPress, zoomRef],
  );

  return (
    <View style={styles.outerWrap}>
      <Pressable
        style={[styles.container, {width: gridWidth, height: gridHeight}]}
        onPress={handlePress}
        onLongPress={handleLongPress}
      >
        {/* Ground plate island behind all tiles */}
        <View
          style={{position: 'absolute', left: 0, top: plantOverhang, zIndex: 0}}
          pointerEvents="none"
        >
          <IsoGroundPlate
            gridSize={gridSize}
            tileWidth={tileWidth}
            tileHeight={tileHeight}
          />
        </View>

        {depthOrder.map(({row, col, depth}) => {
          const plot = plots[row]?.[col];
          if (!plot) return null;

          const {x, y} = isoToScreen(row, col, gridSize, tileWidth, tileHeight);

          let tileType: TileType = 'grass';
          if (plot.locked) {
            tileType = 'locked';
          } else if (!plot.plant) {
            tileType = 'empty';
          } else if (plot.plant.wateredToday) {
            tileType = 'watered';
          } else {
            tileType = 'planted';
          }

          return (
            <View
              key={`${row}-${col}`}
              pointerEvents="none"
              style={[
                styles.plotWrapper,
                {
                  left: x,
                  top: y + plantOverhang,
                  width: tileWidth,
                  zIndex: depth + 1,
                },
              ]}
            >
              <IsometricPlot
                plot={plot}
                tileWidth={tileWidth}
                tileHeight={tileHeight}
                tileType={tileType}
              />
            </View>
          );
        })}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    alignItems: 'center',
    marginVertical: 12,
    overflow: 'visible',
  },
  container: {
    position: 'relative',
  },
  plotWrapper: {
    position: 'absolute',
    alignItems: 'center',
  },
});
