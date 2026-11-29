# Breachline: Last Port

An original offline first-person survival shooter embedded on CensorisLabs at `/games/chronicle/`. The Three.js scene is procedural: a storm-lit container harbor, industrial cover, a distant rift beacon, and original robot/mercenary silhouettes. No remote game service or copied reference assets are used.

The campaign has eight escalating waves and ends with the Warden, a three-phase boss. Six operator palettes can be previewed and equipped; the selected skin is stored in browser `localStorage`. Match state is local to the current session.

## Controls

- **W / A / S / D** move; **Shift** sprint; **Space** jump.
- **Mouse** aim; **right mouse** aim down sights; **left mouse** fire.
- **1 / 2** or **Q** switch weapons; **R** reload; **Escape** pause/resume.

## Build

From this folder, run `npm install` and `npm run build`. The static bundle is written to `dist/`; copy its contents to the website's `public/games/chronicle/` folder. The build uses the absolute `/games/chronicle/` asset base so assets continue to resolve after Vercel's clean-URL redirect. The game itself needs no internet connection after the website assets load.

Design inspiration is limited to escalating survival-wave pacing and a climactic boss encounter. Source notes and citations are in [`docs/game-reference.md`](../../docs/game-reference.md).
