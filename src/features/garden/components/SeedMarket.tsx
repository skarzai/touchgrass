import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {colors} from '../../../shared/theme/colors';
import {useTheme} from '../../../shared/theme/ThemeContext';
import {spacing} from '../../../shared/theme/spacing';
import {
  PLANT_CATALOG,
  type PlantSpecies,
  type PlantRarity,
  rarityColor,
} from '../plantSpecies';
import {
  GardenGrid,
  type GardenGridState,
  SEED_BUY_PRICE,
  SEED_SELL_PRICE,
  PLOT_UNLOCK_PRICE,
} from '../gardenGridState';

interface SeedMarketProps {
  visible: boolean;
  gridState: GardenGridState;
  onStateChange: (state: GardenGridState) => void;
  onClose: () => void;
}

type MarketTab = 'buy' | 'sell';

export function SeedMarket({visible, gridState, onStateChange, onClose}: SeedMarketProps) {
  const { theme: tc } = useTheme();
  const [tab, setTab] = useState<MarketTab>('buy');
  const leaves = gridState.leaves ?? 0;

  const haptic = () => ReactNativeHapticFeedback.trigger('impactLight', {
    enableVibrateFallback: true,
    ignoreAndroidSystemSettings: false,
  });

  const handleBuy = useCallback((species: PlantSpecies) => {
    const price = SEED_BUY_PRICE[species.rarity];
    if (leaves < price) {
      Alert.alert('Not enough leaves!', `You need ${price} leaves but only have ${leaves}.`);
      return;
    }
    const result = GardenGrid.buySeed(species.id);
    if (result) {
      ReactNativeHapticFeedback.trigger('notificationSuccess', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
      onStateChange(result);
    }
  }, [leaves, onStateChange]);

  const handleSell = useCallback((species: PlantSpecies) => {
    const count = gridState.seedInventory[species.id] ?? 0;
    if (count <= 0) return;
    const result = GardenGrid.sellSeed(species.id);
    if (result) {
      haptic();
      onStateChange(result);
    }
  }, [gridState, onStateChange]);

  // Organize catalog by rarity
  const byRarity: Record<PlantRarity, PlantSpecies[]> = {
    common: [],
    uncommon: [],
    rare: [],
    legendary: [],
  };
  for (const sp of PLANT_CATALOG) {
    byRarity[sp.rarity].push(sp);
  }

  const rarityOrder: PlantRarity[] = ['common', 'uncommon', 'rare', 'legendary'];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, {backgroundColor: colors.surface}]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={[styles.headerTitle, {color: colors.textPrimary}]}>Seed Market</Text>
              <Text style={[styles.headerSubtitle, {color: colors.textMuted}]}>Trade seeds for leaves</Text>
            </View>
            <TouchableOpacity style={[styles.closeButton, {backgroundColor: colors.surfaceLight}]} onPress={onClose}>
              <Text style={[styles.closeText, {color: colors.textSecondary}]}>X</Text>
            </TouchableOpacity>
          </View>

          {/* Balance bar */}
          <View style={styles.balanceBar}>
            <Text style={styles.balanceEmoji}>🍃</Text>
            <Text style={styles.balanceAmount}>{leaves}</Text>
            <Text style={styles.balanceLabel}>Leaves</Text>
          </View>

          {/* Tab switcher */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tab, tab === 'buy' && styles.tabActive]}
              onPress={() => { haptic(); setTab('buy'); }}>
              <Text style={[styles.tabText, tab === 'buy' && styles.tabTextActive]}>
                Buy Seeds
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, tab === 'sell' && styles.tabActive]}
              onPress={() => { haptic(); setTab('sell'); }}>
              <Text style={[styles.tabText, tab === 'sell' && styles.tabTextActive]}>
                Sell Seeds
              </Text>
            </TouchableOpacity>
          </View>

          {/* Content */}
          <ScrollView
            style={styles.scrollArea}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>

            {tab === 'buy' ? (
              // ─── BUY TAB ──────────────────────────
              <>
                {rarityOrder.map(rarity => (
                  <View key={rarity}>
                    <View style={styles.rarityHeader}>
                      <View style={[styles.rarityDot, {backgroundColor: rarityColor(rarity)}]} />
                      <Text style={[styles.rarityLabel, {color: rarityColor(rarity)}]}>
                        {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                      </Text>
                    </View>
                    {byRarity[rarity].map(species => {
                      const price = SEED_BUY_PRICE[species.rarity];
                      const canAfford = leaves >= price;
                      const owned = gridState.seedInventory[species.id] ?? 0;
                      return (
                        <View key={species.id} style={styles.seedRow}>
                          <Text style={styles.seedEmoji}>{species.emoji.mature}</Text>
                          <View style={styles.seedInfo}>
                            <Text style={styles.seedName}>{species.name}</Text>
                            <Text style={styles.seedDesc}>{species.description}</Text>
                            <Text style={styles.seedOwned}>Owned: {owned}</Text>
                          </View>
                          <TouchableOpacity
                            style={[styles.priceButton, !canAfford && styles.priceButtonDisabled]}
                            onPress={() => handleBuy(species)}
                            disabled={!canAfford}>
                            <Text style={styles.priceEmoji}>🍃</Text>
                            <Text style={[styles.priceText, !canAfford && styles.priceTextDisabled]}>
                              {price}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </View>
                ))}

                {/* Plot unlock section */}
                <View style={styles.sectionDivider} />
                <View style={styles.rarityHeader}>
                  <Text style={styles.rarityDot}>🔓</Text>
                  <Text style={[styles.rarityLabel, {color: colors.sunYellow}]}>
                    Unlock Plots
                  </Text>
                </View>
                <View style={styles.unlockInfo}>
                  <Text style={styles.unlockText}>
                    Unlock locked plots in your garden for {PLOT_UNLOCK_PRICE} leaves each.
                    Tap a locked plot in the garden to unlock it!
                  </Text>
                </View>
              </>
            ) : (
              // ─── SELL TAB ─────────────────────────
              <>
                {rarityOrder.map(rarity => {
                  const sellable = byRarity[rarity].filter(
                    sp => (gridState.seedInventory[sp.id] ?? 0) > 0,
                  );
                  if (sellable.length === 0) return null;
                  return (
                    <View key={rarity}>
                      <View style={styles.rarityHeader}>
                        <View style={[styles.rarityDot, {backgroundColor: rarityColor(rarity)}]} />
                        <Text style={[styles.rarityLabel, {color: rarityColor(rarity)}]}>
                          {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                        </Text>
                      </View>
                      {sellable.map(species => {
                        const count = gridState.seedInventory[species.id] ?? 0;
                        const sellPrice = SEED_SELL_PRICE[species.rarity];
                        return (
                          <View key={species.id} style={styles.seedRow}>
                            <Text style={styles.seedEmoji}>{species.emoji.mature}</Text>
                            <View style={styles.seedInfo}>
                              <Text style={styles.seedName}>{species.name}</Text>
                              <Text style={styles.seedOwned}>You have: {count}</Text>
                            </View>
                            <TouchableOpacity
                              style={styles.sellButton}
                              onPress={() => handleSell(species)}>
                              <Text style={styles.sellText}>Sell +{sellPrice}</Text>
                              <Text style={styles.priceEmoji}>🍃</Text>
                            </TouchableOpacity>
                          </View>
                        );
                      })}
                    </View>
                  );
                })}

                {/* Empty state */}
                {Object.values(gridState.seedInventory).every(c => c <= 0) && (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyEmoji}>🌰</Text>
                    <Text style={styles.emptyText}>No seeds to sell!</Text>
                    <Text style={styles.emptyHint}>
                      Harvest mature plants to collect seeds, then sell extras here.
                    </Text>
                  </View>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 34, // safe area
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  headerLeft: {},
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textSecondary,
  },

  // Balance bar
  balanceBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: `${colors.grassGreen}1A`,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.sm,
    paddingVertical: 12,
    borderRadius: 16,
    gap: 8,
  },
  balanceEmoji: {
    fontSize: 22,
  },
  balanceAmount: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.grassGreen,
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },

  // Tabs
  tabRow: {
    flexDirection: 'row',
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceLight,
    borderRadius: 12,
    padding: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: colors.grassGreen,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textMuted,
  },
  tabTextActive: {
    color: colors.background,
  },

  // Scroll
  scrollArea: {
    maxHeight: 400,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },

  // Rarity header
  rarityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  rarityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    fontSize: 12,
    overflow: 'hidden',
  },
  rarityLabel: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },

  // Seed row
  seedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    gap: 12,
  },
  seedEmoji: {
    fontSize: 28,
  },
  seedInfo: {
    flex: 1,
  },
  seedName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  seedDesc: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  seedOwned: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },

  // Buy button
  priceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.grassGreen}26`,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  priceButtonDisabled: {
    backgroundColor: colors.border,
  },
  priceEmoji: {
    fontSize: 12,
  },
  priceText: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.grassGreen,
  },
  priceTextDisabled: {
    color: colors.textMuted,
  },

  // Sell button
  sellButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colors.sunYellow}26`,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 4,
  },
  sellText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.sunYellow,
  },

  // Section divider
  sectionDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },

  // Unlock info
  unlockInfo: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 14,
    padding: 14,
  },
  unlockText: {
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 19,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyEmoji: {
    fontSize: 40,
    marginBottom: spacing.sm,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  emptyHint: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    maxWidth: 250,
  },
});
