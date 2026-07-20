# TouchGrass 3.0 — backup copy

This folder is a **safety copy** of the active TouchGrass / BrainRot React Native project, made on 2026-04-29.

## What's in here

Everything you actually wrote or generated:

- `src/` — all React Native code (9 screens incl. Garden, CustomizeAvatar, ScreenTimeAnalytics, LogScreenTime, onboarding flow, plus features/db/native/shared)
- `assets/` — all 25 Sproutly sprite variants (5 stages × 5 moods), sprout-logo, plus design previews
- `ios/` — Xcode project (`BrainRot.xcworkspace`, Swift native modules, Live Activity, Screen Time / Family Controls stack, app icons in `Images.xcassets/`)
- `android/` — Android project
- `.git/` — full commit history (all 17+ commits up through "Fix Evolve button text clipping" on 2026-04-28)
- `package.json`, `Gemfile`, `ios/Podfile` — exact dependency manifests
- `package-lock.json`, `Gemfile.lock`, `ios/Podfile.lock` — pinned versions for reproducible installs
- All your design briefs, launch docs, app store metadata, and preview HTML files

**Total: ~58 MB, 927 files.**

## What's NOT in here (and why)

The following directories were skipped because they're **regenerable from the dependency manifests** and would have bloated the backup from 58 MB to 3.9 GB:

| Skipped | Size | How to regenerate |
|---|---|---|
| `node_modules/` | 503 MB | `npm install` (uses `package-lock.json`) |
| `ios/Pods/` | 1.2 GB | `cd ios && pod install` (uses `Podfile.lock`) |
| `build/` and `ios/build/` | 2.2 GB | Re-build via Xcode or `npm run ios` / `npm run android` |
| `vendor/bundle/` | 26 MB | `bundle install` (uses `Gemfile.lock`) |

If you want the byte-for-byte clone with all build cache included, ask Claude to re-run with no exclusions.

## How to make this folder runnable

If you ever need to actually **build and run** the app from this copy (instead of from `/Users/safeekarzai/BrainRot/`):

```bash
cd "/Users/safeekarzai/Desktop/TouchGrass 3.0"
npm install
cd ios
bundle install        # only needed once on a new machine, for fastlane/CocoaPods
bundle exec pod install
cd ..
npm run ios           # or open ios/BrainRot.xcworkspace in Xcode
```

## Where the canonical version lives

- **Active dev directory:** `/Users/safeekarzai/BrainRot/` — work continues here
- **GitHub remote:** https://github.com/skarzai/touchgrass (private, owner: skarzai)
- **This backup:** `/Users/safeekarzai/Desktop/TouchGrass 3.0/` — frozen snapshot, safe to ignore unless something goes wrong

If you ever need to roll back to this snapshot, you can either copy files out of this folder or `git clone` from GitHub directly.
