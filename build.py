#!/usr/bin/env python3
import os
import zipfile

base = "/workspace/HaloFirefightWeb"
src = os.path.join(base, "src")

with open(os.path.join(src, "styles.css"), "r", encoding="utf-8") as f:
    css = f.read()

js_parts = []
for name in ["audio.js", "world.js", "weapons.js", "entities.js", "game.js"]:
    with open(os.path.join(src, name), "r", encoding="utf-8") as f:
        js_parts.append(f"// ===== {name} =====\n" + f.read())

bundled_js = "\n\n".join(js_parts)

with open("/tmp/halo_firefight_bundle_check.js", "w", encoding="utf-8") as f:
    f.write(bundled_js)

close_script = "</" + "script>"

html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>HALO FIREFIGHT — Alien Canyon 3D FPS (WebGL / Three.js)</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%230b1624'/%3E%3Ccircle cx='32' cy='32' r='20' fill='none' stroke='%234be3ff' stroke-width='5'/%3E%3Ccircle cx='32' cy='32' r='5' fill='%23ffb84d'/%3E%3C/svg%3E" />
  <style>
{css}
  </style>
</head>
<body data-build="v2.0-playable">
  <canvas id="game-canvas"></canvas>

  <!-- MAIN MENU: MATCH SETUP & LIVE 3D SPARTAN ARMOR CUSTOMIZER -->
  <div id="menu-overlay">
    <div class="menu-header">
      <div class="menu-title">
        <h1>HALO FIREFIGHT // BLOOD GULCH</h1>
        <div class="subtitle">Sci-Fi PvE Wave Survival • WebGL / Three.js • Desktop &amp; Mobile Ready</div>
      </div>
      <div class="menu-badge">SPARTAN: 100 HP + 100 SHIELD</div>
    </div>

    <div class="menu-body">
      <div class="panel">
        <h2>Match Setup</h2>
        <div class="form-group">
          <label>Enemies Per Wave <span class="val" id="val-enemies">12</span></label>
          <input type="range" id="cfg-enemies" min="6" max="30" value="12" />
        </div>
        <div class="form-group">
          <label>Difficulty</label>
          <select id="cfg-difficulty">
            <option value="easy">Easy (Medium Bot: 150 HP)</option>
            <option value="normal" selected>Normal (Medium Bot: 200 HP)</option>
            <option value="heroic">Heroic (Medium Bot: 250 HP)</option>
            <option value="legendary">Legendary (Medium Bot: 300 HP)</option>
          </select>
          <div class="diff-note" id="diff-note"></div>
        </div>
        <div class="form-group">
          <label>Server Max Players <span class="val" id="val-maxplayers">4 Players</span></label>
          <input type="range" id="cfg-maxplayers" min="1" max="8" value="4" />
        </div>
        <div class="form-group">
          <label>Friendly AI Spartans <span class="val" id="val-ai">2 AI</span></label>
          <input type="range" id="cfg-ai" min="0" max="4" value="2" />
        </div>
        <div class="form-group" style="margin-top:12px; font-size:11px; color:#9ec5dc; line-height:1.45;">
          <b style="color:#4be3ff;">ARSENAL:</b><br/>
          • <b>SMG:</b> 900 RPM • 4 DMG • 60 Mag • Vertical Foregrip<br/>
          • <b>Assault Rifle:</b> 450 RPM • 10 DMG • 36 Mag<br/>
          • <b>Sniper Rifle:</b> Semi-Auto • 75 DMG • 5 Mag • 4x Scope<br/>
          • Enemies drop weapons &amp; ammo on death!
        </div>
      </div>

      <div class="spartan-preview-hint">LIVE 3D SPARTAN ARMOR PREVIEW • BLOOD GULCH CANYON</div>

      <div class="panel">
        <h2>Spartan Customization</h2>
        <div class="form-group">
          <label>Helmet</label>
          <select id="arm-helmet">
            <option value="markvi" selected>MJOLNIR Mark VI</option>
            <option value="recon">Recon</option>
            <option value="eva">EVA</option>
            <option value="odst">ODST</option>
          </select>
        </div>
        <div class="form-group">
          <label>Chest Armor</label>
          <select id="arm-chest">
            <option value="mjolnir" selected>MJOLNIR Standard</option>
            <option value="commando">Commando Heavy</option>
            <option value="tactical">Tactical Recon</option>
          </select>
        </div>
        <div class="form-group">
          <label>Shoulders</label>
          <select id="arm-shoulders">
            <option value="cqc" selected>CQC</option>
            <option value="security">Security</option>
            <option value="heavy">Heavy Pauldrons</option>
          </select>
        </div>
        <div class="form-group">
          <label>Primary Armor Color</label>
          <div class="swatch-row" id="swatches-primary">
            <div class="swatch active" data-color="#3c6e47" style="background:#3c6e47;"></div>
            <div class="swatch" data-color="#2c5c8f" style="background:#2c5c8f;"></div>
            <div class="swatch" data-color="#8c2d2d" style="background:#8c2d2d;"></div>
            <div class="swatch" data-color="#4e5866" style="background:#4e5866;"></div>
            <div class="swatch" data-color="#b88b32" style="background:#b88b32;"></div>
            <div class="swatch" data-color="#e3e8ee" style="background:#e3e8ee;"></div>
            <input type="color" id="pick-primary" class="color-picker-mini" value="#3c6e47" />
          </div>
        </div>
        <div class="form-group">
          <label>Secondary Trim Color</label>
          <div class="swatch-row" id="swatches-secondary">
            <div class="swatch active" data-color="#1f2833" style="background:#1f2833;"></div>
            <div class="swatch" data-color="#4be3ff" style="background:#4be3ff;"></div>
            <div class="swatch" data-color="#d96b27" style="background:#d96b27;"></div>
            <div class="swatch" data-color="#8c2d2d" style="background:#8c2d2d;"></div>
            <div class="swatch" data-color="#cfd8e3" style="background:#cfd8e3;"></div>
            <input type="color" id="pick-secondary" class="color-picker-mini" value="#1f2833" />
          </div>
        </div>
        <div class="form-group">
          <label>Visor Color</label>
          <div class="swatch-row" id="swatches-visor">
            <div class="swatch active" data-color="#ffb833" style="background:#ffb833;"></div>
            <div class="swatch" data-color="#4be3ff" style="background:#4be3ff;"></div>
            <div class="swatch" data-color="#4dff9e" style="background:#4dff9e;"></div>
            <div class="swatch" data-color="#ff3b4e" style="background:#ff3b4e;"></div>
            <div class="swatch" data-color="#d9e6f2" style="background:#d9e6f2;"></div>
            <input type="color" id="pick-visor" class="color-picker-mini" value="#ffb833" />
          </div>
        </div>
      </div>
    </div>

    <div class="menu-footer">
      <div class="controls-mini">
        <b>WASD</b> Move • <b>Mouse</b> Aim • <b>LMB</b> Fire • <b>RMB</b> Zoom/Scope • <b>Space</b> Jump • <b>Shift</b> Sprint • <b>Ctrl</b> Crouch<br/>
        <b>R</b> Reload • <b>Q / Scroll</b> Switch Weapon • <b>E</b> Pickup/Swap • <b>F</b> Melee • <b>Tab</b> Scoreboard • <b>M</b> Mute • <b>Esc</b> Menu
      </div>
      <button id="btn-launch" class="btn-primary">START FIREFIGHT</button>
    </div>
  </div>

  <!-- IN-GAME HUD -->
  <div id="hud" class="hidden">
    <div id="damage-vignette"></div>
    <div id="shield-flash"></div>

    <div class="hud-top-left">
      <div class="wave-title" id="wave-title">WAVE 1 • NORMAL</div>
      <div class="wave-sub" id="wave-sub">HOSTILES: 12 • SCORE: 0</div>
      <div class="perf-stats" id="perf-stats">120 FPS • 1920x1080</div>
    </div>

    <div class="hud-top-center">
      <div class="bar-wrap"><div class="shield-bar" id="shield-bar"></div></div>
      <div class="health-wrap"><div class="health-bar" id="health-bar"></div></div>
      <div class="vitals-readout" id="vitals-text">SHIELD 100 | HEALTH 100</div>
    </div>

    <div class="hud-top-right">
      <canvas id="radar-canvas" width="144" height="144"></canvas>
      <button id="btn-hud-pause">MENU / PAUSE</button>
    </div>

    <div id="alert-banner">⚠ DRONE ALERT — REINFORCEMENTS CONVERGING!</div>

    <div id="wave-banner">
      <div class="wb-main">WAVE 1</div>
      <div class="wb-sub">HOSTILES INBOUND</div>
    </div>

    <div id="crosshair" class="ar">
      <div class="ch-ring"></div>
      <div class="ch-dot"></div>
    </div>
    <div id="hitmarker"></div>

    <div id="lock-hint">Click game screen to lock mouse • WASD Move • Left Click Shoot • Right Click Scope</div>

    <div class="hud-bottom-left">
      <div id="pickup-prompt">[E] Swap Weapon</div>
      <div id="feed-log"></div>
      <div class="squad-box" id="squad-box">FRIENDLY AI SQUAD: 2 / 2 ACTIVE</div>
    </div>

    <div class="hud-bottom-right">
      <div class="weapon-name" id="weapon-name">MA5D Assault Rifle</div>
      <div class="ammo-row">
        <span class="ammo-mag" id="ammo-mag">36</span>
        <span class="ammo-res" id="ammo-res">/ 144</span>
      </div>
      <div class="weapon-sub" id="weapon-sub">[Q] SMG (60/180)</div>
      <div class="reload-bar-wrap" id="reload-bar-wrap"><div class="reload-bar-fill" id="reload-bar-fill"></div></div>
    </div>

    <!-- ON-SCREEN TOUCH CONTROLS (MOBILE / TABLET) -->
    <div id="touch-controls">
      <div id="touch-look-zone"></div>
      <div id="touch-joy-zone"><div id="touch-joy-knob"></div></div>
      <div class="touch-btn-cluster">
        <button class="tbtn" id="tbtn-scope">SCOPE</button>
        <button class="tbtn" id="tbtn-reload">RLD</button>
        <button class="tbtn tbtn-fire" id="tbtn-fire">FIRE</button>
        <button class="tbtn" id="tbtn-swap">SWAP</button>
        <button class="tbtn" id="tbtn-jump">JUMP</button>
        <button class="tbtn" id="tbtn-pickup">PICK</button>
      </div>
    </div>
  </div>

  <!-- SNIPER HIGH-ZOOM SCOPE OVERLAY -->
  <div id="sniper-scope">
    <div class="scope-ring"></div>
    <div class="scope-cross-h"></div>
    <div class="scope-cross-v"></div>
    <div class="scope-info" id="scope-ammo">4x OPTIC • 5 / 15</div>
  </div>

  <!-- TAB SCOREBOARD -->
  <div id="scoreboard">
    <h3>Firefight Tactical Scoreboard</h3>
    <div id="score-meta" style="font-size:11px; color:#9ec5dc; margin-bottom:10px; font-family:monospace;"></div>
    <table>
      <thead><tr><th>Spartan</th><th>Kills</th><th>Deaths</th><th>Score</th><th>Status</th></tr></thead>
      <tbody id="score-body"></tbody>
    </table>
  </div>

  <div id="click-lock-banner" class="click-lock-banner">Click to Lock Mouse</div>

  <!-- PAUSE MENU -->
  <div id="pause-overlay">
    <div class="modal-card">
      <h2>MATCH PAUSED</h2>
      <div class="form-group" style="text-align:left;">
        <label>Mouse Sensitivity</label>
        <input type="range" id="cfg-sens" min="0.8" max="5.0" step="0.1" value="2.2" />
      </div>
      <div class="form-group" style="text-align:left;">
        <label style="justify-content:flex-start; gap:10px; cursor:pointer;">
          <input type="checkbox" id="cfg-invert" /> Invert Y-Axis
        </label>
      </div>
      <div class="modal-actions">
        <button id="btn-resume" class="btn-primary">RESUME FIREFIGHT</button>
        <button id="btn-restart" class="btn-secondary">RESTART MATCH</button>
        <button id="btn-back-menu" class="btn-secondary">MATCH SETUP &amp; ARMOR</button>
      </div>
    </div>
  </div>

  <!-- GAME OVER -->
  <div id="gameover-overlay">
    <div class="modal-card">
      <h2 style="color:#ff3b4e;">SPARTAN DOWN</h2>
      <div id="gameover-stats" style="font-family:monospace; color:#bdeaff; margin:12px 0;"></div>
      <div class="modal-actions">
        <button id="btn-retry" class="btn-primary">DEPLOY AGAIN</button>
        <button id="btn-gameover-menu" class="btn-secondary">RETURN TO MATCH SETUP</button>
      </div>
    </div>
  </div>

  <script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js">{close_script}
  <script>
{bundled_js}
  {close_script}
</body>
</html>
"""

index_path = os.path.join(base, "index.html")
with open(index_path, "w", encoding="utf-8") as f:
    f.write(html)

zip_path = "/workspace/HaloFirefightWeb.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
    zf.write(index_path, arcname="HaloFirefightWeb/index.html")
    zf.write(os.path.join(base, "README.md"), arcname="HaloFirefightWeb/README.md")

print(f"Built {index_path}: {os.path.getsize(index_path):,} bytes")
print(f"Built {zip_path}: {os.path.getsize(zip_path):,} bytes")
