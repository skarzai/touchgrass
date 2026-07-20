# TouchGrass — Design Brief for Stitch AI

## The App
**TouchGrass** is a free, privacy-first screen time management app for iOS & Android. Think Duolingo meets Forest app — playful, motivating, nature-themed. All data stays on-device. No subscription.

## Core Metaphor
Your real life is a **digital garden**. The less time you spend on your phone, the more your garden grows. Scroll too much and it wilts. The mascot is a cute green grass creature (see mascot.png in assets).

## Brand & Theme
- **Dark mode base** with forest green tones
- Primary: #34D399 (grass green)
- Background: #0A1A14 (deep forest)
- Accents: #38BDF8 (sky blue), #FBBF24 (sun yellow), #FB923C (coral orange)
- Surface cards: #122620 with subtle gradient borders
- Nature-inspired, playful but not childish
- Haptic feedback on interactions
- Smooth animations (60fps reanimated)

## Current Mascot
A round green character with big eyes, leaf/grass sprouts, sitting on grass. Very cute, Duolingo-owl energy. See the attached mascot.png. We want to make him MORE interesting — maybe different expressions, poses, or states based on your screen time health.

---

## SCREENS THAT NEED DESIGN IDEAS

### 1. HOME SCREEN (highest priority)
**Current state:**
- Hero gradient at top (dark green → background)
- Streak counter ("X day streak")
- Brain avatar (mascot) with pulsing animated rings, shows health score percentage
- "Customize" button below avatar
- 3 stat chips row: Screen Time, Goal, Pickups
- Progress ring with time used vs goal
- "Where Your Time Went" — top 3 apps with gradient usage bars
- "The Cost of Screen Time" — lifetime projection card (X years of your life)

**What we want:**
- Make the mascot section MORE engaging — maybe the mascot reacts to your usage (happy when low, sad when high, sleeping at night, etc.)
- The stat chips feel generic — could they be more garden-themed? (water level, sunlight, soil health?)
- The "Where Your Time Went" section could be more visual
- The lifetime cost card is powerful but could hit harder with better visual design
- Consider: should the home screen feel like looking at your garden? With the mascot tending it?
- The overall layout is functional but doesn't feel special enough yet

### 2. APP LIMITS SCREEN
**Current state:**
- List of apps with category-colored icons, time limits, enable/disable toggles
- Empty state: big emoji, "No Limits Set" text, "Add First Limit" button
- Green gradient FAB (floating action button) to add new limits

**What we want:**
- The limit cards could be more visual — maybe show a usage bar vs limit bar?
- Empty state could be more inviting/fun
- How to make this feel like "protecting your garden from pests" (apps = pests eating your garden?)
- Could limits have visual indicators (red = close to limit, green = lots of time left)?

### 3. FOCUS MODE SCREEN
**Current state:**
- Quick start duration buttons (5min, 15min, 30min, 1hr, 2hr)
- Pomodoro section with rounds
- Custom timer with text inputs
- Active session: big countdown timer, "End Session" button
- During break: different styling, "Skip Break" option

**What we want:**
- Active focus session should feel IMMERSIVE — like you're in a zen garden
- Could the mascot be meditating during focus? Or watering the garden?
- The duration picker could be more visual (maybe garden-themed cards instead of plain buttons)
- Timer could feel more premium — animated ring countdown?
- Consider: ambient nature sounds or visual rain/sun animation during focus?

### 4. SETTINGS SCREEN
**Current state:**
- Daily goal picker (1h, 1.5h, 2h, 3h, 4h buttons)
- Notification toggles (limit warnings, daily report)
- Reminder toggles (usage warnings, periodic check-ins, daily nudges)
- Data section (export, clear)
- About section

**What we want:**
- Settings is functional but bland
- Could sections feel more like garden settings? ("Watering Schedule" for notifications, "Garden Plot" for goal?)
- Make it feel cohesive with the rest of the app's personality

---

## DESIGN DIRECTION QUESTIONS FOR STITCH

1. **Home screen layout**: What's the best way to make the mascot/garden section feel alive and engaging? Should it take up more screen real estate?

2. **Mascot states**: How should the mascot look in different states? (thriving, okay, wilting, dead?) What poses/expressions?

3. **Garden visualization**: Should there be an actual garden view somewhere? Like a pixel-art garden that grows over time? Where does this live — home screen, or its own tab?

4. **Color usage**: Are we using enough color variety or is it too monochrome green? Where should the accent colors (blue, yellow, orange) show up more?

5. **Card designs**: Our GradientCard component has a subtle gradient border + glow effect. What patterns/layouts work best inside these cards?

6. **Empty states**: When there are no limits, no usage data, etc. — what illustrations/designs make these moments feel intentional rather than broken?

7. **Micro-interactions**: What small animations or visual feedback would make the app feel more premium? (button presses, state changes, navigation transitions)

---

## TECH CONSTRAINTS
- React Native (iOS + Android)
- Dark theme only (for now)
- Animations via react-native-reanimated (Lottie/Rive also available)
- SVG support via react-native-svg
- No web views, native components only
- Mascot is currently a PNG with SVG accessories overlaid

## COMPETITORS FOR REFERENCE
- **Brain Rot** ($20/mo) — Brain mascot that decays, peach/cream theme, very polished onboarding
- **Forest** — Plant trees by staying off phone, pixel art
- **Opal** — Premium feel, minimal, subscription-based
- **One Sec** — Breathing intervention before opening apps

We want the playfulness of Duolingo, the nature theme of Forest, and the premium feel of Opal — but FREE and with our unique garden/grass mascot.
