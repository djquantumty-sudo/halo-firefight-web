# Halo Firefight — WebGL / Three.js 3D FPS

A self-contained, browser-ready 3D sci-fi PvE wave survival FPS inspired by **Halo: Firefight** and **Blood Gulch**, built with **Three.js** and **Web Audio API**.

## Quick Play
- **Play Online (GitHub Pages):** Open `https://djquantumty-sudo.github.io/halo-firefight-web/` in any modern desktop browser (Chrome, Edge, Firefox, Safari).
- **Play Locally:** Double-click `index.html` directly—no build step or local server required.

## Core Features
- **Spartan Super Soldier:** `100 Health` + `100 Rechargeable Shield` (4.5s recharge delay, 30/s recharge rate, low-shield warning alarm).
- **Match Setup & Live 3D Armor Customizer:**
  - Configure **Enemy Count per Wave** (`6–30`), **Difficulty** (`Easy / Normal / Heroic / Legendary`), **Server Max Players** (`1–8`), and **Friendly AI Spartans** (`0–4`).
  - Live rotating 3D Spartan customizer with **Helmet** (Mark VI, Recon, EVA, ODST), **Chest** (MJOLNIR, Commando, Tactical), **Shoulders** (CQC, Security, Heavy), plus **Primary, Secondary, and Visor** color selectors.
- **Blood Gulch–Inspired Alien Canyon:** ~220m × 110m rolling red-ochre valley, towering canyon walls, North & South fortified sci-fi bases with walkable roof ramps, central rock cover, and an alien skybox with a ringed gas giant and twin moons.
- **High-Refresh Sharp Rendering:** Uncapped `requestAnimationFrame` (120Hz+ ready) with crisp DPR scaling and live FPS/resolution telemetry.

## Weapons (Shared by Player, Friendly AI & Robot Enemies)
| Weapon | Fire Mode | Fire Rate | Damage | Magazine | Notes |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **M7 Tactical SMG** | Full-Auto | 900 RPM | 4 | 60 | Short-range, visible vertical foregrip |
| **MA5D Assault Rifle** | Full-Auto | 450 RPM | 10 | 36 | Mid/short-range workhorse |
| **SRS99 Sniper Rifle** | **Semi-Auto (Click-to-Fire)** | 110 RPM cap | 75 | 5 | High-zoom `4x` tactical scope on Right Click |

*Enemy robots drop their weapons on death: walk over a matching weapon to scavenge ammo, or press `E` to swap (2-weapon carry limit).*

## Robot Enemy Classes
- **Small Swarm Robot:** `50 HP` (no shield), fast agile pack units armed with SMGs.
- **Medium Trooper Robot:** Player-sized, `200 HP` base (no shield), scales by difficulty (**Easy: 150**, **Normal: 200**, **Heroic: 250**, **Legendary: 300**), uses AR / SMG / Sniper.
- **Flying Robot Drone:** `175 HP` (no shield), hovers over the canyon and triggers an **Alert / Call Reinforcements** pulse + siren that directs nearby robots to converge on your location.

## Default Halo PC Controls
| Input | Action |
| :--- | :--- |
| `W A S D` | Move |
| `Mouse` | Aim / Look (Pointer Lock) |
| `Left Click` | Fire (Sniper requires click per shot) |
| `Right Click` | Zoom / Sniper Scope |
| `Space` | Jump |
| `Shift` | Sprint |
| `Ctrl` / `C` | Crouch |
| `R` | Reload |
| `Q` / `1` / `2` / `Scroll` | Switch Weapon |
| `E` | Pick Up / Swap Dropped Weapon |
| `F` | Melee Bash |
| `Tab` | Hold for Scoreboard |
| `M` | Mute / Unmute Audio |
| `Esc` | Pause & Settings Menu |
