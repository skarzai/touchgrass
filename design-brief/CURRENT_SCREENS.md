# Current Screen Layouts — Technical Reference

## Navigation Structure
- **Bottom tabs**: Home, Limits, Focus, Settings
- **Home tab** is a stack: Home → Usage Detail → Customize Avatar

---

## HOME SCREEN (HomeScreen.tsx)
```
[Hero Gradient: dark green → background]
  [Streak badge: "X day streak"]
  [Avatar Section]
    - Mascot PNG (200x200) with pulsing animated rings
    - 2 concentric rings that breathe (opacity + scale)
    - Health score % below
    - State label ("Thriving" / "Not Bad" / "Slipping" / "Cooked")
    - Tagline text
  [Customize Button: "Customize"]

[3 Stat Chips Row]
  - Screen Time (green gradient bg)
  - Goal (blue gradient bg)
  - Pickups (orange gradient bg)

[Progress Row]
  - Animated progress ring (72px)
  - Time display + "of X goal" text

[Top Apps Card — "Where Your Time Went"]
  - Header with "See all" link
  - Up to 3 app rows:
    - Category-colored circle icon
    - App name + time
    - Gradient usage bar (proportional to top app)
    - Category label

[Lifetime Cost Card]
  - "The Cost of Screen Time"
  - Giant number: X.X years
  - "years of your life"
  - Breakdown text with highlighted numbers
  - Motivational subtext
```

## APP LIMITS SCREEN (AppLimitsScreen.tsx)
```
[FlatList of limit cards]
  Each card:
    - Category-colored app icon circle
    - App name
    - Limit amount or "Blocked"
    - Enable/disable toggle switch
    - "Remove" text button

[Empty State]
  - Big timer emoji (56px)
  - "No Limits Set" heading
  - Descriptive text
  - "Add First Limit" gradient button

[FAB: green gradient circle, bottom-right, "+" icon]
```

## FOCUS MODE SCREEN (FocusModeScreen.tsx)
```
[Idle State]
  [Quick Start Section]
    - "Quick Start" heading
    - Row of duration buttons: 5m, 15m, 30m, 1h, 2h
    - Each is a gradient-bordered card

  [Pomodoro Section]
    - "Pomodoro Timer" heading
    - Round selector (1-6 rounds)
    - "Start Pomodoro" gradient button

  [Custom Timer Section]
    - Focus duration input (minutes)
    - Break duration input (optional)
    - Rounds input
    - "Start Custom" button

[Active Session State]
  - Session type label ("Focus Session" / "Pomodoro")
  - BIG countdown timer (fontSize 64)
  - Phase indicator (if pomodoro: "Focus" or "Break", round X/Y)
  - "End Session" danger button
  - "Skip Break" button (during breaks)

[Session Complete]
  - Celebration emoji
  - "Session Complete!" text
  - Stats summary
```

## SETTINGS SCREEN (SettingsScreen.tsx)
```
[Daily Goal Card]
  - "Daily Goal" heading
  - Current goal display
  - 5 goal buttons: 1h, 1.5h, 2h, 3h, 4h
  - Active = green gradient, inactive = surfaceLight

[Notifications Card]
  - Limit Warning toggle
  - Daily Report toggle

[Reminders Card]
  - Usage Warnings toggle
  - Periodic Check-ins toggle
  - Daily Nudges toggle

[Data Card]
  - "Export Data (CSV)" button
  - "Clear All Data" danger button

[Developer Card]
  - "Replay Onboarding" blue button

[About Card]
  - TouchGrass branding
  - Version 1.0.0
  - Privacy description
```

## CUSTOMIZE AVATAR SCREEN (CustomizeAvatarScreen.tsx)
```
[Live Preview]
  - Small BrainAvatar with current accessories
  - Updates in real-time as user selects items

[Slot Tabs: Hats | Glasses | Jewelry | Effects]
  - Horizontal tab bar

[Accessory Grid]
  - 3-column grid of accessory options
  - Each shows emoji + name
  - Green checkmark if equipped
  - Lock icon if not unlocked
  - "None" option to clear slot

[Currently Wearing Summary]
  - Shows all 4 equipped slots
```

---

## Shared Components Available
- **GradientCard** — card with gradient border glow
- **GradientButton** — animated pill button with haptic (primary/danger/blue variants)
- **ProgressRing** — SVG animated ring
- **StatChip** — gradient background stat display
- **AppIconCircle** — category-colored gradient circle with initial
- **TimeDisplay** — formatted time with size variants
- **BrainAvatar** — mascot + animated rings + accessory overlay
