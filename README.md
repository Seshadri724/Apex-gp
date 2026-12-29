# APEX GP 26 — Photoreal WebGL2 F1 Engine (Vite + Three.js)

A production-ready **Vite + Three.js (WebGL2)** Formula 1 racing engine built for **actual real-world high-poly `.glb` F1 car models**, **4K `.hdr` image-based lighting**, and **post-processing (`UnrealBloomPass`, `SMAAPass`, `ACESFilmicToneMapping`)** with a clean EA Sports F1-style broadcast HUD.

## Quick Start

```bash
npm install
npm run dev
```

## Loading Real-World High-Poly F1 Cars & 4K HDRIs

The engine ships with a **drag-and-drop live asset loader** and auto-loads from `/public`:

1. **High-poly F1 Car (`.glb` / `.gltf`)**:
   - Place your model at: `public/models/f1_car.glb`
   - *Or* drag and drop any `.glb` file directly onto the running browser window!
   - The engine automatically normalizes scale (~5.5m F1 length), aligns ground contact, enables soft shadows, boosts clearcoat reflections, and hooks up steering/DRS/brake-glow nodes if named (`wheel_fl`, `wheel_fr`, `wheel_rl`, `wheel_rr`, `drs_flap`).
2. **4K Studio / Circuit HDRI (`.hdr`)**:
   - Place any equirectangular `.hdr` at: `public/hdr/circuit.hdr` (great free 4K HDRIs are on **Poly Haven**).
   - *Or* drag and drop any `.hdr` file directly onto the browser window!
   - The engine compiles it through `PMREMGenerator` for real-time reflections across glossy clearcoat bodywork, helmet visors, and wet tarmac.

## Controls

- **W / ↑**: Accelerate
- **S / ↓**: Brake / Harvest ERS
- **A / D or ← / →**: Steer
- **Shift / Space**: Deploy ERS Overtake
- **E / F**: Open DRS Rear Flap (in green zones)
- **C**: Toggle Broadcast Chase / T-Cam Onboard
- **L**: Toggle Dynamic Racing Line
- **P / Esc**: Pause
