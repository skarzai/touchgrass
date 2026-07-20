# TouchGrass 🌱

**Screen time, grown differently.** A React Native app that turns reducing your phone use into a game: grow a garden every time you put your phone down, and watch it wilt when you can't.

> Built with the iOS DeviceActivity / Family Controls frameworks — native screen-time tracking and app blocking, no VPN tricks, no DNS hijacking, fully on-device.

---

## What it does

- **Your garden grows when you don't scroll.** A "Sproutly" mascot evolves seed → sprout → sapling → bloom → tree based on your real screen-time habits. Hit your daily goal and it grows; go over and it wilts.
- **Protect the canopy.** Set daily limits on distracting apps using iOS Screen Time. Hit the limit and the app is blocked.
- **Zen Sanctuary.** A deep-focus timer with gentle haptics and a meditating Sproutly; earn rare accessories for staying off your phone.
- **Customize your Sproutly.** Unlock hats, glasses, jewelry, and aura effects by hitting streaks and focus goals.
- **Real analytics.** Daily / weekly / monthly breakdowns, top "garden pests," pickup counts, and a "Cost of Screen Time" reality check.
- **Privacy first.** Everything stays on device — no accounts, no servers, no analytics, no ads.

## Tech stack

| Area | Choices |
|------|---------|
| Framework | React Native 0.84, React 19, TypeScript |
| Navigation | React Navigation (native-stack + bottom-tabs) |
| Animation | Reanimated 4, Worklets, Rive, Linear Gradient |
| Styling | NativeWind / Tailwind |
| State | Zustand |
| Storage | op-sqlite, MMKV |
| Charts | react-native-gifted-charts |
| Native iOS | Custom Swift module over **DeviceActivity**, **FamilyControls**, and **ManagedSettings** for on-device screen-time data and app blocking |
| Notifications | Notifee |

## Architecture highlights

- **On-device only.** Screen-time data is read through a custom native `PlatformUsage` module built on Apple's DeviceActivity framework — no network calls, no backend.
- **Native ↔ JS bridge** for surfacing usage data and enforcing app limits via ManagedSettings.
- Feature-organized `src/` (app, screens, features, hooks, native, db, shared).

## Running locally

```bash
npm install
cd ios && bundle install && bundle exec pod install && cd ..

# iOS (requires a Mac + Xcode; Family Controls entitlement needed for full functionality)
npm run ios

# Android
npm run android

# Metro bundler
npm start
```

> **Note:** The screen-time and app-blocking features require Apple's Family Controls entitlement and a physical device. The rest of the app (garden, customization, focus timer, navigation) runs in the simulator.

## Status

Version 1.0 — feature-complete and prepared for App Store submission (`com.safee.TouchGrass`). See `docs/` for product and launch notes.

---

*Built by [@skarzai](https://github.com/skarzai) — a screen-time app for people who wanted to actually solve their own scrolling problem.*
