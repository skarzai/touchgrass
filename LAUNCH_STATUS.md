# TouchGrass — Launch Status

**App:** TouchGrass (com.safee.TouchGrass)
**Version:** 1.0.0 (build 1)
**Contact:** touch.grass.mena@gmail.com
**Stack:** React Native 0.84 bare, TypeScript strict, iOS Family Controls (Distribution APPROVED)

---

## ✅ Done

- **Xcode version bump** — MARKETING_VERSION=1.0.0, CURRENT_PROJECT_VERSION=1 (all 6 build configs)
- **App icon** — 1024×1024 RGB (no alpha), all iPhone sizes present in `AppIcon.appiconset`
- **Privacy Policy** — hosted at https://skarzai.github.io/touchgrass-site/ (GitHub Pages + Jekyll)
- **Support page** — hosted at https://skarzai.github.io/touchgrass-site/support
- **App Store metadata draft** — `/Users/safeekarzai/BrainRot/app-store-metadata.md`
- **Sister UX feedback applied:**
  - HomeScreen logo header removed
  - Garden→Home tab rename
  - My Garden as own tab (5 tabs total: Home / Garden / Limits / Focus / Settings)
  - Prominent streak badge (🔥, 20px value)
  - Share button (native Share.share with stage emoji + health + streak)
  - Watermark `🌱 touchgrass.app` on hero
- **Avatar QA:**
  - Per-stage scale factors (HAT/FACE/NECK_STAGE_SCALE)
  - Pivot-based scaling via `scaleAroundPivot()`
  - FACE_STAGE_OFFSET for tree +14, bloom +2
  - Chains on belly (y=73-82), pendants y=84-92
  - Nerd glasses r=7.5, arms shortened
  - Vampire fangs removed
  - PARCHED variants created (lime green + sad) — distinct from WILTING (desaturated)
- **Zen/Focus screen redesigns:**
  - Top half: eyebrow + headline ABOVE mascot, 100px mascot with radial glow
  - Bottom half: gradient timer ring (#34D399 → #38BDF8 → #A78BFA)
  - Mode picker: solo / pomodoro / deepwork

---

## 🚧 In Progress

### Screenshots (interrupted, demo seeder is staged)

Files ready but need to reload + capture:
- `src/dev/demoSeed.ts` — seeds bloom stage, 14-day streak, thriving, equipped accessories (crown, sunglasses, goldchain, sparkle), 30 days of usage across 10 apps. Gated by `SEED_DEMO = true` + `dev.demoSeeded.v3` MMKV flag.
- `src/app/App.tsx` — imports + calls `runDemoSeedIfNeeded()` in first useEffect.

**To resume:**
1. Confirm with user they want to continue
2. Reload Metro: `curl -s -X POST "http://localhost:8081/reload"`
3. Verify simulator shows thriving bloom + 14-day streak
4. Capture 5 screenshots at 1290×2796 (iPhone 15 Pro Max frame):
   - Home (garden hero with streak)
   - Garden grid
   - Limits (app blocking)
   - Focus (zen timer)
   - Settings / Customize avatar
5. **CRITICAL: flip `SEED_DEMO = false` or delete `demoSeed.ts` + import before shipping**

---

## ⏳ Remaining Before Ship

- [ ] **Capture 5 App Store screenshots** @ 1290×2796
- [ ] **Remove demoSeed.ts** (flip flag or delete file + import line in App.tsx)
- [ ] **TestFlight upload** — Xcode → Product → Archive → Distribute → App Store Connect
- [ ] **App Store Connect submission:**
  - Paste metadata from `app-store-metadata.md`
  - Attach 5 screenshots
  - Privacy policy URL: https://skarzai.github.io/touchgrass-site/
  - Support URL: https://skarzai.github.io/touchgrass-site/support
  - Review notes mentioning Family Controls entitlement
  - Submit for review

---

## Key File Paths

| File | Purpose |
|---|---|
| `src/app/App.tsx` | Entry point; currently calls `runDemoSeedIfNeeded()` |
| `src/dev/demoSeed.ts` | **TEMP** — seed demo data, remove before ship |
| `src/screens/HomeScreen.tsx` | Home with streak badge + share + watermark |
| `src/screens/FocusModeScreen.tsx` | Zen timer with gradient ring + mode picker |
| `src/features/avatar/AccessoryOverlay.tsx` | Per-stage accessory positioning/scaling |
| `src/features/garden/sproutlyAssets.ts` | Mood variant image map (happy/neutral/parched/sad) |
| `ios/BrainRot.xcodeproj/project.pbxproj` | Version 1.0.0, build 1 |
| `privacy-policy.md` | Source for GitHub Pages site |
| `app-store-metadata.md` | App Store Connect copy |

---

## Notes

- **GitHub user:** skarzai (authenticated via `gh`)
- **GitHub Pages repo:** touchgrass-site (jekyll-theme-minimal)
- **Simulator UUID:** 5B3B5701-7E5F-42A7-9F5A-774BFC219576 (iPhone 15 Pro Max or similar 1290×2796)
- **MMKV settings bucket:** `touchgrass-settings`
- **Demo seed flag key:** `dev.demoSeeded.v3`
