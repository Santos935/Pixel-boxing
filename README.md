# Pixel Boxing

A pixel-art boxing game for Android. Build your own fighter, pick a stance and physique, spend stat points, and climb the ladder to the championship.

## Download
Open the **Releases** page and download the newest `PixelBoxing-vX.apk`. Every push to `main` builds a new one automatically.

## What's in v0.2
- Blocky pixel fighters with faces that react (angry, hurt, dazed, happy)
- Walk-around gym: Locker, Coach, Speed Bag, Heavy Bag, Jump Rope, Shop, Ring
- Training mini-games that give XP and coins
- Combos (One-Two, Triple Threat, Full House and more)
- 2 unlockable techniques per stance (level 4 and level 8)
- Recurring rival, Jett Navarro, who picks the stance that beats yours
- Coin shop: headbands, trunk patterns, tattoos, mouthguards, special gloves, ring entrances
- 4 stances with specials, 3 physiques, 5 stats, free respec, 6-fighter ladder

## Project layout
- `android/app/src/main/assets/` — the game: `data.js` (fighters, moves, shop), `draw.js` (pixel art), `fight.js`, `training.js`, `gym.js`, `ui.js`
- `android/` — the Android app wrapper
- `.github/workflows/build-apk.yml` — automatic APK builds
