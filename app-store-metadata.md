# TouchGrass — App Store Connect Metadata

Copy-paste the sections below into App Store Connect when submitting.

---

## App Information

**App name** (30 chars max):
```
TouchGrass
```

**Subtitle** (30 chars max):
```
Screen time, grown differently
```

**Category**:
- Primary: **Health & Fitness**
- Secondary: **Productivity**

**Bundle ID**: `com.safee.TouchGrass`

**Age rating**: 4+ (no mature content, no user-generated content)

**Price**: Free

---

## Promotional Text (170 chars max — updates without resubmit)

```
Grow a garden every time you put your phone down. Set limits on the apps that steal your time, unlock custom hats and accessories, and watch your Sproutly thrive.
```

---

## Description (4,000 chars max)

```
Your screen time is killing you slowly — 19 years on your phone over a lifetime. TouchGrass makes you feel it. And fix it.

Plant a Sproutly. Grow it into a tree. Watch it wilt when you can't put your phone down. This is a screen time app that actually makes you care.

🌱 YOUR GARDEN GROWS WHEN YOU DON'T SCROLL
Your Sproutly mascot evolves from seed → sprout → sapling → bloom → tree based on your real screen time habits. Hit your daily goal, earn growth points. Go over, and watch it wilt. Neglect it long enough and it regresses.

🛡️ PROTECT THE CANOPY
Set daily limits on distracting apps using iOS Screen Time. When you hit the limit, the app is blocked. Instagram, TikTok, YouTube, games — pick your pests, lock them out.

🧘 ZEN SANCTUARY
Deep focus timer with gentle haptics and a meditating Sproutly. 15 min, 30 min, 1 hour, 2 hours — stay off your phone, earn focus sessions, unlock rare accessories.

✨ CUSTOMIZE YOUR SPROUTLY
Earn hats, glasses, jewelry, and aura effects by hitting streaks and focus goals. Crown (7-day streak), AirPods (7 days), Ninja Headband (10 focus sessions), Saiyan Aura (10 days).

📊 REAL ANALYTICS
Daily, weekly, monthly breakdowns. Top "garden pests" (the apps wasting your time). Category breakdowns. Pickup counts. A brutally honest "Cost of Screen Time" reality check.

🔒 PRIVACY FIRST
Everything stays on your device. No accounts. No servers. No data sharing. No ads. No subscriptions. Just you, your phone habits, and your garden.

HOW IT WORKS:
• Grant Screen Time / Family Controls permission (one-time, on-device)
• Set your daily screen time goal
• Check in daily to water your Sproutly
• Set app limits for the distractions you want to block
• Evolve through 5 growth stages as your discipline grows

Built with the new iOS DeviceActivity framework. No VPN tricks. No DNS hijacking. Native screen time, done right.

Touch grass. Grow a garden.
```

---

## Keywords (100 chars max, comma-separated)

```
screen time,focus,digital wellness,app blocker,habit tracker,mindfulness,productivity,phone addiction
```

---

## Support URL

> ⚠️ **You need to provide this.** Options:
> - A landing page on your personal site
> - A GitHub repo README (public): `https://github.com/<you>/touchgrass-support`
> - Free: Carrd.co, Notion public page, Linktree

---

## Marketing URL (optional)

Same as support URL or separate landing page.

---

## Privacy Policy URL

> ⚠️ **Required.** See `privacy-policy.md` in this repo — host it somewhere public and link here.

---

## Copyright

```
© 2026 <Your Name / Your Company>
```

---

## Version Release

- **Version number**: 1.0.0
- **Build number**: Start at 1, increment every upload
- **What's New**: (first release)
```
Welcome to TouchGrass 🌱

Grow a garden every time you put down your phone. Set app limits. Focus deeply. Earn accessories. Reclaim your attention.

This is version 1.0 — built in public, shipped by someone who wanted to actually solve their own scrolling problem.
```

---

## App Review Information

**Contact info** (not public):
- First name: <your first name>
- Last name: <your last name>
- Phone: <phone>
- Email: <email>

**Demo account**: Not required (no login)

**Notes for reviewer**:
```
TouchGrass uses Apple's Family Controls / DeviceActivity / ManagedSettings
frameworks to track on-device screen time and block selected apps when the
user's daily limit is reached. All data stays on-device — no network calls,
no accounts, no analytics.

Family Controls distribution entitlement was approved on <date>.

To test the core flow:
1. Launch app → go through onboarding
2. On Home screen, tap "Customize" to see the avatar customization
3. Tap "Protect" tab → tap "Set App Limits" → select apps → pick a duration
4. Tap "Zen" tab → start a focus session
5. All screen time data is pulled via PlatformUsage native module (DeviceActivity)
```

---

## Screenshots Required

Per device size, 3–10 PNGs (or JPEGs), no transparency:

| Size class | Resolution | How many |
|-----------|------------|----------|
| **6.7" iPhone** (15/16 Pro Max) | 1290 × 2796 | 3 minimum, 5 recommended |
| **6.5" iPhone** (11 Pro Max / XS Max) | 1242 × 2688 | 3 minimum |
| **5.5" iPhone** (fallback — optional) | 1242 × 2208 | 3 minimum if you want legacy support |

**Suggested screenshot sequence:**
1. Home screen with thriving Sproutly at sapling/bloom stage
2. Screen Time Analytics (the line chart + ring stats)
3. Protect screen with 2-3 apps limited
4. Zen Sanctuary mid-focus-session
5. CustomizeAvatar showing equipped crown + sunglasses + gold chain

**Pro tip**: Use `xcrun simctl io booted screenshot` on iPhone 17 Pro simulator at 1290×2796 — native resolution.

---

## In-App Purchases

None for v1.0 — app is free with no IAP.

If "Pro" tier is added later (diamond chain, rainbow aura), those will need to be set up under this section.
