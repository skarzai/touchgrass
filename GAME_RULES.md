# TouchGrass — Complete Game Rules & Mechanics

---

## 1. Brain Health System

### Health Score Formula
- **Base score:** `1.0 - (usageMs / (goalMs * 2))`
  - 0 usage = 1.0 (perfect)
  - At goal = 0.5
  - At 2x goal = 0.0
- **Streak multiplier:**
  - 1-3 day streak: +5% (x1.05)
  - 4-6 day streak: +10% (x1.1)
  - 7+ day streak: +15% (x1.15)
- Final score clamped to [0.0, 1.0]

### Brain States
| State | Score Range |
|-------|------------|
| Healthy | >= 0.75 |
| Okay | 0.50 - 0.74 |
| Degraded | 0.25 - 0.49 |
| Rotted | < 0.25 |

### Streak Calculation
- Looks back 30 days
- Requires health_score >= 0.5 for the day to count
- Breaks on first day below threshold
- Cached once per daily calculation

### Daily Goal
- Default: **2 hours** (7,200,000 ms)
- User-configurable in Settings

---

## 2. Garden Vitals

### Two Vitals (each 0.0 - 1.0)
| Vital | Source | Decay |
|-------|--------|-------|
| Water | Manual watering | -0.3 overnight |
| Sunlight | Mirrors brain health score | Updates daily |

### Vital Thresholds
| Threshold | Water | Sunlight |
|-----------|-------|----------|
| Minimum for growth | >= 0.3 | >= 0.4 |
| Bonus growth (1.5x) | >= 0.7 | >= 0.7 |
| Critical (neglect) | < 0.15 | < 0.15 |

### Garden Health States
| State | Condition |
|-------|-----------|
| Thriving | Both vitals >= 0.7 AND average >= 0.75 |
| Healthy | Both vitals above minimums |
| Parched | A vital below minimum, none critical |
| Wilting | Any vital < 0.15 |

### Watering
- Fills to: `max(0.85, min(1.0, currentLevel + 0.5))`
- Decays **-0.3** overnight
- "Water All" sets wateredToday flag for all active plots

---

## 3. Garden Grid

### Grid Initialization (3x3)
- Corners locked: [0,0], [0,2], [2,0], [2,2]
- Starter seeds: 3 Daisy, 1 Sunflower

### Grid Expansion
| Grid Size | Unlock Requirement |
|-----------|--------------------|
| 4x4 | 5 plants grown |
| 5x5 | 15 plants grown |

New expansion plots start locked on perimeter, unlocked inside.

### Daily Growth Tick
- Grows **once per day** if: all vitals above minimums AND plot watered
- Normal growth: **+1.0 point**
- Bonus growth: **+1.5 points** (all vitals >= 0.7)
- No growth if any vital is critical
- Neglect counter increments on critical days
- After **3 consecutive neglect days**: regress to previous stage + reset neglect

---

## 4. Plant Species

| Species | Rarity | Growth Days | Unlock Condition |
|---------|--------|------------|------------------|
| Daisy | Common | 3 | Default (free) |
| Sunflower | Common | 5 | Default (free) |
| Tulip | Common | 4 | 3 Focus Sessions |
| Cactus | Uncommon | 7 | 7 Focus Sessions |
| Bonsai | Uncommon | 10 | 5-Day Streak |
| Mushroom | Uncommon | 6 | 5 Plants Grown |
| Cherry Blossom | Rare | 14 | 15 Focus Sessions |
| Crystal Flower | Legendary | 21 | 14-Day Streak |

### Rarity Weights (Random Drops)
| Rarity | Weight |
|--------|--------|
| Common | 50% |
| Uncommon | 30% |
| Rare | 15% |
| Legendary | 5% |

---

## 5. Plant Growth Stages

### Stage Progression (per-plant)
| Stage | Trigger |
|-------|---------|
| Seed | Just planted |
| Sprout | growthPoints < 20% of species.growthDays |
| Growing | 20% - 70% of species.growthDays |
| Mature | >= 100% of species.growthDays |
| Wilting | Mature + unharvested >= 3 days |
| Dead | Wilting + total days >= species.growthDays + 5 |

### Wilting / Death Timeline
- **Day 0 - Mature:** Plant is ready to harvest
- **Day 3:** Becomes Wilting (still harvestable with penalty)
- **Day 5+:** Becomes Dead (lost forever)

---

## 6. Harvest System

### Harvest Rules
- Only **mature** and **wilting** plants can be harvested
- Harvesting removes the plant and clears the plot

### Seed Drops by Rarity
| Rarity | Min Seeds | Max Seeds |
|--------|-----------|-----------|
| Common | 1 | 1 |
| Uncommon | 1 | 2 |
| Rare | 2 | 3 |
| Legendary | 2 | 4 |

### Rarity Upgrade Chance (on harvest)
| From | To | Chance |
|------|----|--------|
| Common | Uncommon | 15% |
| Uncommon | Rare | 20% |
| Rare | Legendary | 25% |
| Legendary | — | 0% (capped) |

### Wilting Penalty
- Always drops **minimum** seeds (no bonus roll)
- No rarity upgrade chance

---

## 7. Streak Rewards

### 30-Day Repeating Cycle
| Cycle Day | Reward | Label |
|-----------|--------|-------|
| Day 1-2 | 1x Common seed | Day {N} |
| Day 3 | 2x Common seeds | 3-day streak! |
| Day 4-6 | 1x Common seed | Day {N} |
| Day 7 | 1x Uncommon seed | 1-week streak! |
| Day 8-13 | 1x Common seed | Day {N} |
| Day 14 | 2x Uncommon seeds | 2-week streak! |
| Day 15-20 | 1x Common seed | Day {N} |
| Day 21 | 1x Uncommon seed | 3-week streak! |
| Day 22-29 | 1x Common seed | Day {N} |
| Day 30 | 1x Rare seed | 30-day streak! |

### Claiming Rules
- Must have streak >= 1
- One claim per calendar day (tracked via MMKV `streak.lastClaimDate`)
- Seeds are random picks from the rarity tier
- After day 30, cycle repeats (day 31 = day 1)

---

## 8. Focus Mode

### Session Types

**Zen Mode (Custom Duration)**
- Quick presets: 15min, 30min, 1hr, 2hr
- Custom duration supported

**Pomodoro Mode**
- Focus phase: **25 minutes**
- Break phase: **5 minutes**
- Default: **4 rounds**

### Session Persistence
- Stored in MMKV (`focus.session`)
- Tracks: isActive, mode, phase, startedAt, endsAt, totalDurationMs
- Survives app background / closure
- Completion checked on app foreground & daily tick

### Focus Session Rewards
- Each completed focus session = **1 seed**
- Seed species picked from unlocked pool (weighted by rarity)
- Max **1 seed per session per day** tracked via `lastSeedAwardDate`

### Leaf Rewards
- Each completed focus session earns **+5 leaves**
- Leaves are the garden currency used in the Seed Market

---

## 9. Avatar Customization

### Accessory Slots
- **Hat** (head)
- **Face** (glasses/mask)
- **Neck** (jewelry/weapon)
- **Effect** (aura/particles)

### Accessory Unlock Conditions

#### Hats
| Item | Unlock |
|------|--------|
| Baseball Cap | Free |
| Pink Bow | Free |
| Party Hat | 1 Focus Session |
| Top Hat | 3-Day Streak |
| Crown | 7-Day Streak |
| Warrior Helmet | 14-Day Streak |
| Cowboy Hat | 30-Day Streak |
| Ninja Headband | 10 Focus Sessions |
| Grad Cap | 10 Exam Sessions |

#### Face
| Item | Unlock |
|------|--------|
| Sunglasses | Free |
| Monocle | 5-Day Streak |
| Nerd Glasses | 5 Exam Sessions |
| Mask | 15 Focus Sessions |

#### Neck
| Item | Unlock |
|------|--------|
| Gold Star | Free |
| Heart Necklace | Free |
| Medal | 7-Day Streak |
| Katana | 14-Day Streak |
| Trophy | 50 Focus Sessions |
| Diamond Chain | Pro Only |

#### Effects
| Item | Unlock |
|------|--------|
| Sparkle | Free |
| Leaf | Free |
| On Fire | 5-Day Streak |
| Starry | 10-Day Streak |
| Power Aura | 10-Day Streak |
| Lightning | 25 Focus Sessions |
| Chakra Swirl | 10 Exam Sessions |
| Rainbow Aura | Pro Only |

---

## 10. Sproutly Companion

### Garden Growth Stages (Global)
| Stage | Growth Points Needed |
|-------|---------------------|
| Seed | 0 |
| Sprout | 2 |
| Sapling | 5 |
| Bush | 10 |
| Bloom | 18 |
| Tree | 30 |

- Sproutly's appearance changes with garden growth stage
- User can rename (default: "Sproutly")
- Equipped accessories display on Sproutly everywhere (Home, Garden, Customize)

---

## 11. App Limits & Blocking

### Limit Model
- Per-app daily limit in milliseconds
- `daily_limit_ms = 0` means fully blocked
- Each limit has an `is_enabled` toggle

### Blocking Behavior
- Usage tracked against daily limit
- Warning at threshold
- Block overlay when exceeded (Android: foreground service, iOS: ManagedSettings shield)

---

## 12. Settings

| Setting | Default | Description |
|---------|---------|-------------|
| Daily Goal | 2 hours | Screen time target |
| Theme | Dark | Visual mode |
| Limit Warnings | On | Alert when approaching limit |
| Daily Report | On | End-of-day summary |
| Usage Warnings | On | Real-time usage alerts |
| Periodic Check-ins | On | Reminders to check app |
| Daily Nudges | On | Motivational nudges |
| Pro Status | Off | Unlocks pro-only items |

---

## 13. Key Game Loops

### Daily Loop
1. Brain health score computed from screen time + streak bonus
2. Garden vitals updated (water decays, sunlight = brain health) + daily 10 leaf bonus
3. Garden health state determined from vitals
4. Growth tick: +1 or +1.5 points per plot (if conditions met)
5. Wilting/death timers advance on unharvested mature plants
6. Neglect counter tracks consecutive critical days
7. Streak reward available if streak >= 1 and unclaimed today

### Plant Lifecycle
1. **Plant** — consume 1 seed from inventory
2. **Grow** — daily tick adds growth points (requires watering + vitals)
3. **Mature** — ready to harvest at 100% growth
4. **Harvest** — remove plant, earn seeds (rarity-based drops + upgrade chance)
5. **Neglect** — wilting at day 3, dead at day 5 (reduced/no rewards)

### Focus Session Loop
1. Start zen or pomodoro session
2. Timer counts down (persisted across app background)
3. On completion: +1 seed, +5 leaves, increment session count
4. Pomodoro: auto-advance to break phase, then next round

### Streak Loop
1. Each day with health score >= 0.5 extends streak
2. Day below 0.5 breaks streak to 0
3. Daily reward claim (1 per day, tier based on 30-day cycle)
4. Milestone rewards at days 3, 7, 14, 21, 30
