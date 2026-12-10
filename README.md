# Pixel Boxing

A pixel-art boxing game for Android. Build your own fighter, pick a stance and physique, spend stat points, and climb the ladder to the championship.

## Download
Open the **Releases** page and download the newest `PixelBoxing-vX.apk`. Every push to `main` builds a new one automatically.

## What's in v0.1
- Fighter creator: name, skin, hair, trunks, gloves
- 4 stances, each with its own special: Peekaboo (Dempsey Roll), Out-Boxer (Flicker Barrage), Counter-Puncher (Cross Counter), Slugger (Gazelle Punch)
- 3 physiques: Lightweight, Middleweight, Heavyweight
- Stats: Power, Speed, Stamina, Chin, Defense — +3 points every level, free reset anytime
- Fast leveling: XP for every fight (wins and losses)
- 6-fighter ladder up to the champion
- 3 rounds, knockdowns, 10-count, TKO, decisions

## Project layout
- `android/app/src/main/assets/` — the game (HTML + JavaScript)
- `android/` — the Android app wrapper
- `.github/workflows/build-apk.yml` — automatic APK builds
