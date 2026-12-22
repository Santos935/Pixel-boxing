# Pixel Boxing

A pixel-art boxing game for Android. Build your own fighter, pick a stance and physique, spend stat points, and climb the ladder to the championship.

## Download
Open the **Releases** page and download the newest `PixelBoxing-vX.apk`. Every push to `main` builds a new one automatically.

## New in v0.4
- Cinematic art style (default): realistic fighters with lighting, a grand-hall arena, moving camera
- Slim HUD with HP numbers, joystick movement, round icon buttons
- Restyled menus; the classic pixel look is still available in Settings → Art Style

## New in v0.3
- Simple controls: big PUNCH and POWER buttons that pick the right punch and chain combos for you
- Auto-guard, auto step-in, button size options (Normal / Large / Huge)
- Easy / Normal / Hard difficulty
- Settings menu (title screen, gym, pause)
- One-tap gym navigation bar
- Tutorial and free sparring with Coach Abe
- On-screen hints (COUNTER NOW!, SPECIAL READY!)
- Slow-motion knockdowns, chiptune music, daily coin bonus, 14 trophies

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
