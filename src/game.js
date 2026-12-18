/* Main Game Loop, Player Spartan Controller, HUD, Radar & Live 3D Customizer */
(function () {
  const WDEFS = window.FirefightWeapons.DEFS;
  const DIFFS = window.FirefightEntities.DIFFICULTY_CONFIG;

  const game = {
    state: 'menu', // 'menu' | 'playing' | 'paused' | 'gameover'
    config: {
      enemyCount: 12,
      difficulty: 'normal',
      maxPlayers: 4,
      friendlyAi: 2,
      armor: {
        helmet: 'markvi',
        chest: 'mjolnir',
        shoulders: 'cqc',
        primaryColor: '#3c6e47',
        secondaryColor: '#1f2833',
        visorColor: '#ffb833',
      },
      sensitivity: 0.0022,
      invertY: false,
    },
    player: {
      pos: new THREE.Vector3(0, 1.5, -62),
      vel: new THREE.Vector3(),
      yaw: Math.PI, // facing +Z toward central canyon
      pitch: 0,
      onGround: true,
      crouching: false,
      eyeHeight: 1.72,
      health: 100,
      maxHealth: 100,
      shield: 100,
      maxShield: 100,
      shieldDelay: 0,
      recharging: false,
      kills: 0,
      deaths: 0,
      score: 0,
      slots: [], // 2-weapon carry limit
      activeSlot: 0,
      fireCooldown: 0,
      reloading: false,
      reloadTimer: 0,
      zoomed: false,
      meleeCooldown: 0,
      meleeAnim: 0,
      recoilOffset: 0,
      bobPhase: 0,
    },
    input: {
      keys: {},
      mouseDown: false,
      triggerReleased: true, // Enforces semi-auto click-to-fire for Sniper Rifle
      pointerLocked: false,
      wasEverLocked: false,
      dragLook: false,
      lastMouseX: 0,
      lastMouseY: 0,
      joyX: 0,
      joyY: 0,
      isTouchDevice: ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.innerWidth <= 900),
    },
    wave: 1,
    waveIntermission: 0,
    enemies: [],
    allies: [],
    pickups: [],
    alertBannerTimer: 0,
    damageFlash: 0,
    shieldFlash: 0,
    hitmarkerTimer: 0,
    fpsFrames: 0,
    fpsAccum: 0,
    fpsDisplay: 120,
  };

  // Three.js Renderer, Scene & Cameras
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 500);
  scene.add(camera);

  // First-person weapon anchor attached to camera
  const viewmodelAnchor = new THREE.Group();
  camera.add(viewmodelAnchor);
  let activeViewmodel = null;

  // Build Blood Gulch Alien Canyon World & Tracers
  const world = new window.FirefightWorld(scene);
  const tracers = new window.FirefightWeapons.TracerSystem(scene);

  // Live 3D Spartan Customizer Preview Stage (standing near North Base overlook)
  const previewAnchor = new THREE.Group();
  const previewGroundY = world.getSurfaceHeight(0, -64, 1);
  previewAnchor.position.set(0, previewGroundY, -64);
  scene.add(previewAnchor);

  const previewPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.35, 0.18, 28),
    new THREE.MeshStandardMaterial({ color: 0x1c2836, roughness: 0.4, metalness: 0.7 })
  );
  previewPedestal.position.y = 0.09;
  previewAnchor.add(previewPedestal);
  const previewRing = new THREE.Mesh(
    new THREE.RingGeometry(1.18, 1.28, 32),
    new THREE.MeshBasicMaterial({ color: 0x4be3ff, side: THREE.DoubleSide })
  );
  previewRing.rotation.x = -Math.PI / 2;
  previewRing.position.y = 0.19;
  previewAnchor.add(previewRing);

  let previewSpartan = null;
  function rebuildPreviewSpartan() {
    if (previewSpartan) previewAnchor.remove(previewSpartan);
    previewSpartan = window.FirefightEntities.buildSpartanMesh(game.config.armor);
    previewSpartan.position.y = 0.18;
    previewAnchor.add(previewSpartan);
  }
  rebuildPreviewSpartan();

  // DOM References
  const elMenu = document.getElementById('menu-overlay');
  const elHud = document.getElementById('hud');
  const elShieldBar = document.getElementById('shield-bar');
  const elHealthBar = document.getElementById('health-bar');
  const elVitalsText = document.getElementById('vitals-text');
  const elWaveTitle = document.getElementById('wave-title');
  const elWaveSub = document.getElementById('wave-sub');
  const elPerfStats = document.getElementById('perf-stats');
  const elWeaponName = document.getElementById('weapon-name');
  const elAmmoMag = document.getElementById('ammo-mag');
  const elAmmoRes = document.getElementById('ammo-res');
  const elWeaponSub = document.getElementById('weapon-sub');
  const elReloadWrap = document.getElementById('reload-bar-wrap');
  const elReloadFill = document.getElementById('reload-bar-fill');
  const elCrosshair = document.getElementById('crosshair');
  const elHitmarker = document.getElementById('hitmarker');
  const elScope = document.getElementById('sniper-scope');
  const elScopeAmmo = document.getElementById('scope-ammo');
  const elAlertBanner = document.getElementById('alert-banner');
  const elWaveBanner = document.getElementById('wave-banner');
  const elPickupPrompt = document.getElementById('pickup-prompt');
  const elFeedLog = document.getElementById('feed-log');
  const elSquadBox = document.getElementById('squad-box');
  const elDmgVignette = document.getElementById('damage-vignette');
  const elShieldFlash = document.getElementById('shield-flash');
  const elScoreboard = document.getElementById('scoreboard');
  const elScoreBody = document.getElementById('score-body');
  const elScoreMeta = document.getElementById('score-meta');
  const elPause = document.getElementById('pause-overlay');
  const elGameOver = document.getElementById('gameover-overlay');
  const elClickLock = document.getElementById('click-lock-banner');
  const radarCanvas = document.getElementById('radar-canvas');
  const radarCtx = radarCanvas.getContext('2d');

  // Helper: HUD Feed Notification
  function addFeed(msg) {
    const div = document.createElement('div');
    div.className = 'feed-item';
    div.textContent = msg;
    elFeedLog.appendChild(div);
    while (elFeedLog.children.length > 4) elFeedLog.removeChild(elFeedLog.firstChild);
    setTimeout(() => { if (div.parentNode) div.parentNode.removeChild(div); }, 4200);
  }

  function showWaveBanner(main, sub) {
    elWaveBanner.querySelector('.wb-main').textContent = main;
    elWaveBanner.querySelector('.wb-sub').textContent = sub;
    elWaveBanner.classList.add('show');
    setTimeout(() => elWaveBanner.classList.remove('show'), 2800);
  }

  function makeWeaponSlot(weaponId) {
    const def = WDEFS[weaponId];
    return { id: weaponId, mag: def.magSize, reserve: def.startReserve };
  }

  function equipViewmodel(weaponId) {
    if (activeViewmodel) viewmodelAnchor.remove(activeViewmodel);
    activeViewmodel = window.FirefightWeapons.buildWeaponModel(weaponId, false);
    activeViewmodel.position.set(0.24, -0.22, -0.44);
    viewmodelAnchor.add(activeViewmodel);

    elCrosshair.className = weaponId;
    updateWeaponHUD();
  }

  function updateWeaponHUD() {
    const slot = game.player.slots[game.player.activeSlot];
    if (!slot) return;
    const def = WDEFS[slot.id];
    const other = game.player.slots[1 - game.player.activeSlot];
    elWeaponName.textContent = def.name;
    elAmmoMag.textContent = slot.mag;
    elAmmoMag.classList.toggle('low', slot.mag <= Math.ceil(def.magSize * 0.25));
    elAmmoRes.textContent = '/ ' + slot.reserve;
    elWeaponSub.textContent =
      (other ? '[Q] ' + WDEFS[other.id].shortName + ' (' + other.mag + '/' + other.reserve + ')' : '') +
      (window.FirefightAudio.muted ? '  •  MUTED [M]' : '  •  [M] Mute');
    if (elScopeAmmo) elScopeAmmo.textContent = '4x OPTIC • ' + slot.mag + ' / ' + slot.reserve;
  }

  // Spawn Pickups when an enemy robot dies
  function spawnPickup(weaponId, pos) {
    const mesh = window.FirefightWeapons.buildWeaponModel(weaponId, true);
    const y = world.getSurfaceHeight(pos.x, pos.z, pos.y) + 0.55;
    mesh.position.set(pos.x, y, pos.z);
    scene.add(mesh);
    game.pickups.push({
      id: weaponId,
      mesh,
      baseY: y,
      pos: new THREE.Vector3(pos.x, y, pos.z),
      ammo: WDEFS[weaponId].magSize,
      life: 45,
    });
  }

  // Clear all active combat entities
  function clearMatchEntities() {
    for (const e of game.enemies) scene.remove(e.mesh);
    for (const a of game.allies) scene.remove(a.mesh);
    for (const p of game.pickups) scene.remove(p.mesh);
    game.enemies = [];
    game.allies = [];
    game.pickups = [];
  }

  // Spawn a Firefight Wave
  function spawnWave(waveNum) {
    const baseCount = game.config.enemyCount + (waveNum - 1) * 3;
    const diffKey = game.config.difficulty;

    // Guaranteed mix: ~45% Small Swarm (50HP), ~35% Medium Trooper (200HP scaled), ~20% Flying Drone (175HP)
    const droneCount = Math.max(1, Math.round(baseCount * 0.2));
    const medCount = Math.max(2, Math.round(baseCount * 0.35));
    const smallCount = Math.max(2, baseCount - droneCount - medCount);

    const spawnList = [];
    for (let i = 0; i < smallCount; i++) spawnList.push('small');
    for (let i = 0; i < medCount; i++) spawnList.push('medium');
    for (let i = 0; i < droneCount; i++) spawnList.push('drone');

    for (let i = 0; i < spawnList.length; i++) {
      const kind = spawnList[i];
      // Spawn around South Base & Mid-South Canyon so enemies advance toward the player
      const angle = (Math.random() - 0.5) * Math.PI * 1.4;
      const dist = 36 + Math.random() * 58;
      let sx = Math.max(-44, Math.min(44, Math.sin(angle) * 42 + (Math.random() - 0.5) * 14));
      let sz = Math.max(-18, Math.min(88, 12 + Math.random() * 72));
      if (Math.hypot(sx - game.player.pos.x, sz - game.player.pos.z) < 26) {
        sz = game.player.pos.z > 0 ? -55 : 68;
      }
      const sy = kind === 'drone' ? world.getTerrainHeight(sx, sz) + 7 : world.getSurfaceHeight(sx, sz, 2);
      const bot = new window.FirefightEntities.EnemyRobot(kind, new THREE.Vector3(sx, sy, sz), diffKey, scene);
      game.enemies.push(bot);
    }

    // Respawn any downed Friendly AI Spartans between waves
    for (let i = 0; i < game.allies.length; i++) {
      if (!game.allies[i].alive) {
        const sp = game.player.pos.clone().add(new THREE.Vector3((i - 1.5) * 2.5, 0, 2));
        sp.y = world.getSurfaceHeight(sp.x, sp.z, sp.y);
        game.allies[i].respawn(sp);
      }
    }

    window.FirefightAudio.playWaveStart();
    showWaveBanner('WAVE ' + waveNum, baseCount + ' HOSTILES INBOUND • ' + DIFFS[diffKey].label.toUpperCase());
  }

  // Start / Restart Match
  function startMatch() {
    window.FirefightAudio.init();
    clearMatchEntities();
    previewAnchor.visible = false;

    const p = game.player;
    p.pos.set(0, world.getSurfaceHeight(0, -60, 2), -60);
    p.vel.set(0, 0, 0);
    p.yaw = Math.PI;
    p.pitch = 0;
    p.health = 100;
    p.shield = 100;
    p.shieldDelay = 0;
    p.recharging = false;
    p.kills = 0;
    p.deaths = 0;
    p.score = 0;
    p.slots = [makeWeaponSlot('ar'), makeWeaponSlot('smg')];
    p.activeSlot = 0;
    p.reloading = false;
    p.zoomed = false;
    setZoom(false);
    equipViewmodel('ar');

    // Spawn a complimentary Sniper Rifle pickup on the North Base roof & front crates so players can test immediately too
    spawnPickup('sniper', new THREE.Vector3(0, 0.5, -50));

    // Spawn Friendly AI Spartans (0-4)
    for (let i = 0; i < game.config.friendlyAi; i++) {
      const ax = (i - (game.config.friendlyAi - 1) / 2) * 3.2;
      const az = -56;
      const ay = world.getSurfaceHeight(ax, az, 2);
      game.allies.push(new window.FirefightEntities.FriendlySpartan(i, new THREE.Vector3(ax, ay, az), scene));
    }

    game.wave = 1;
    game.waveIntermission = 0;
    game.state = 'playing';
    elMenu.classList.add('hidden');
    elPause.classList.remove('show');
    elGameOver.classList.remove('show');
    elHud.classList.remove('hidden');

    spawnWave(1);
    const elTouch = document.getElementById('touch-controls');
    const elLockHint = document.getElementById('lock-hint');
    if (game.input.isTouchDevice) {
      if (elTouch) elTouch.classList.add('active');
      if (elLockHint) elLockHint.classList.remove('show');
    } else {
      if (elTouch) elTouch.classList.remove('active');
      if (elLockHint) elLockHint.classList.add('show');
      requestPointerLock();
    }
  }

  window.HALO_FIREFIGHT_VERSION = '2.0';
  window.__HALO_GAME__ = game;

  function requestPointerLock() {
    if (game.input.isTouchDevice) return;
    try {
      if (canvas.requestPointerLock) {
        const res = canvas.requestPointerLock();
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch (_err) {
      // Pointer lock unavailable (e.g. mobile/iframe/webview); game still plays via drag-look
    }
  }

  function setZoom(zoomed) {
    const slot = game.player.slots[game.player.activeSlot];
    if (!slot) zoomed = false;
    game.player.zoomed = zoomed;
    const isSniper = slot && slot.id === 'sniper';
    elScope.classList.toggle('active', zoomed && isSniper);
    elCrosshair.style.display = (zoomed && isSniper) ? 'none' : 'block';
    if (activeViewmodel) activeViewmodel.visible = !(zoomed && isSniper);
  }

  function startReload() {
    const p = game.player;
    const slot = p.slots[p.activeSlot];
    if (!slot || p.reloading) return;
    const def = WDEFS[slot.id];
    if (slot.mag >= def.magSize || slot.reserve <= 0) return;
    p.reloading = true;
    p.reloadTimer = def.reloadTime;
    setZoom(false);
    elReloadWrap.classList.add('show');
    window.FirefightAudio.playReload();
  }

  function switchWeapon(targetSlot) {
    const p = game.player;
    if (p.slots.length < 2) return;
    const next = targetSlot !== undefined ? targetSlot : (1 - p.activeSlot);
    if (next === p.activeSlot || !p.slots[next]) return;
    p.activeSlot = next;
    p.reloading = false;
    elReloadWrap.classList.remove('show');
    setZoom(false);
    equipViewmodel(p.slots[p.activeSlot].id);
  }

  function performMelee() {
    const p = game.player;
    if (p.meleeCooldown > 0) return;
    p.meleeCooldown = 0.65;
    p.meleeAnim = 0.22;
    window.FirefightAudio.playMelee();

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const origin = camera.position;
    for (let i = 0; i < game.enemies.length; i++) {
      const e = game.enemies[i];
      if (!e.alive) continue;
      const center = e.pos.clone().add(new THREE.Vector3(0, e.kind === 'drone' ? 0 : e.height * 0.55, 0));
      const toE = center.sub(origin);
      const dist = toE.length();
      if (dist < 3.4 && toE.normalize().dot(forward) > 0.65) {
        applyPlayerDamageToEnemy(e, 65);
        break;
      }
    }
  }

  function applyPlayerDamageToEnemy(enemy, dmg) {
    const killed = enemy.takeDamage(dmg);
    game.hitmarkerTimer = 0.14;
    elHitmarker.style.opacity = '1';
    elHitmarker.classList.toggle('kill', killed);
    window.FirefightAudio.playHitmarker(killed);

    if (killed) {
      game.player.kills++;
      game.player.score += enemy.scoreValue;
      scene.remove(enemy.mesh);
      spawnPickup(enemy.weaponId, enemy.pos);
      const label = enemy.kind === 'small' ? 'Swarm Bot' : enemy.kind === 'drone' ? 'Recon Drone' : 'Trooper Bot';
      addFeed('Eliminated ' + label + ' (+' + enemy.scoreValue + ')');
    }
  }

  // Player Shooting (Hitscan raycast against enemies & world with spread + tracers)
  const raycaster = new THREE.Raycaster();
  function firePlayerWeapon() {
    const p = game.player;
    const slot = p.slots[p.activeSlot];
    if (!slot || p.reloading || p.fireCooldown > 0) return;

    const def = WDEFS[slot.id];
    if (slot.mag <= 0) {
      startReload();
      return;
    }

    // Semi-auto enforcement for Sniper Rifle
    if (!def.auto) {
      if (!game.input.triggerReleased) return;
      game.input.triggerReleased = false;
    }

    slot.mag--;
    p.fireCooldown = 60 / def.rpm;
    p.recoilOffset = Math.min(0.12, p.recoilOffset + def.recoilKick);
    p.pitch = Math.min(Math.PI / 2 - 0.05, p.pitch + def.recoilKick * (p.zoomed ? 0.35 : 0.65));

    window.FirefightAudio.playWeapon(def.id, 1.0);
    updateWeaponHUD();

    const spread = p.zoomed ? def.adsSpread : def.spread;
    const dir = new THREE.Vector3(
      (Math.random() - 0.5) * spread * 2,
      (Math.random() - 0.5) * spread * 2,
      -1
    ).normalize().applyQuaternion(camera.quaternion);

    const origin = camera.position.clone();
    raycaster.set(origin, dir);
    raycaster.far = def.range;

    // Check world geometry first to get max unobstructed distance
    let hitDist = def.range;
    const worldHits = raycaster.intersectObjects(world.solidMeshes, false);
    if (worldHits.length > 0) hitDist = worldHits[0].distance;

    // Check living enemies (fast analytic ray-sphere/capsule test for crisp hitboxes at 120Hz)
    let hitEnemy = null;
    let bestEnemyDist = hitDist;
    let isHeadshot = false;

    for (let i = 0; i < game.enemies.length; i++) {
      const e = game.enemies[i];
      if (!e.alive) continue;
      // Test upper & lower body spheres
      const pts = e.kind === 'drone'
        ? [{ y: 0, r: 0.78, head: false }]
        : [
            { y: e.height * 0.85, r: e.radius * 0.65, head: true },
            { y: e.height * 0.48, r: e.radius * 0.92, head: false },
          ];
      for (const pt of pts) {
        const c = new THREE.Vector3(e.pos.x, e.pos.y + pt.y, e.pos.z);
        const oc = c.sub(origin);
        const t = oc.dot(dir);
        if (t < 0 || t > bestEnemyDist) continue;
        const dSq = oc.lengthSq() - t * t;
        if (dSq <= pt.r * pt.r) {
          bestEnemyDist = t;
          hitEnemy = e;
          isHeadshot = pt.head;
        }
      }
    }

    const endPoint = origin.clone().addScaledVector(dir, bestEnemyDist);
    const muzzleWorld = new THREE.Vector3(0.22, -0.15, -0.7).applyMatrix4(camera.matrixWorld);
    tracers.spawn(muzzleWorld, endPoint, def.tracerColor, def.id === 'sniper');

    if (hitEnemy) {
      const dmg = (def.id === 'sniper' && isHeadshot) ? def.damage * 1.4 : def.damage;
      applyPlayerDamageToEnemy(hitEnemy, dmg);
    }

    if (slot.mag === 0 && slot.reserve > 0) {
      startReload();
    }
  }

  function damagePlayer(amount) {
    if (game.state !== 'playing') return;
    const p = game.player;
    p.shieldDelay = 4.5;
    p.recharging = false;

    const hadShield = p.shield > 0;
    if (p.shield > 0) {
      const absorb = Math.min(p.shield, amount);
      p.shield -= absorb;
      amount -= absorb;
      game.shieldFlash = 0.25;
      if (p.shield <= 0 && hadShield) {
        window.FirefightAudio.playShieldBreak();
      } else {
        window.FirefightAudio.playShieldHit();
      }
    }
    if (amount > 0) {
      p.health = Math.max(0, p.health - amount);
      game.damageFlash = 0.45;
    }

    if (p.health <= 0) {
      p.deaths++;
      game.state = 'gameover';
      setZoom(false);
      if (document.pointerLockElement) document.exitPointerLock();
      document.getElementById('gameover-stats').textContent =
        'Reached Wave ' + game.wave + '  •  Kills: ' + p.kills + '  •  Score: ' + p.score;
      elGameOver.classList.add('show');
    }
  }

  // Weapon pickup / ammo scavenge check
  let nearestPickup = null;
  function updatePickups(dt) {
    const p = game.player;
    nearestPickup = null;
    let nearestDist = 2.9;

    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      pk.life -= dt;
      pk.mesh.rotation.y += dt * 1.5;
      pk.mesh.position.y = pk.baseY + Math.sin(performance.now() * 0.004 + i) * 0.09;

      if (pk.life <= 0) {
        scene.remove(pk.mesh);
        game.pickups.splice(i, 1);
        continue;
      }

      const d = Math.hypot(pk.pos.x - p.pos.x, pk.pos.z - p.pos.z);
      if (d < 2.2) {
        // Auto-scavenge ammo if player carries this weapon
        const owned = p.slots.find(s => s.id === pk.id);
        if (owned) {
          const def = WDEFS[pk.id];
          if (owned.reserve < def.maxReserve) {
            const added = Math.min(pk.ammo, def.maxReserve - owned.reserve);
            owned.reserve += added;
            window.FirefightAudio.playPickup();
            addFeed('Scavenged +' + added + ' ' + def.shortName + ' Ammo');
            updateWeaponHUD();
            scene.remove(pk.mesh);
            game.pickups.splice(i, 1);
            continue;
          }
        }
      }
      if (d < nearestDist) {
        const alreadyHas = p.slots.some(s => s.id === pk.id);
        if (!alreadyHas) {
          nearestDist = d;
          nearestPickup = { pk, idx: i };
        }
      }
    }

    if (nearestPickup) {
      elPickupPrompt.textContent = '[E] Swap for ' + WDEFS[nearestPickup.pk.id].name;
      elPickupPrompt.classList.add('show');
    } else {
      elPickupPrompt.classList.remove('show');
    }
  }

  function swapPickup() {
    if (!nearestPickup) return;
    const p = game.player;
    const { pk, idx } = nearestPickup;
    const oldSlot = p.slots[p.activeSlot];

    // Replace active slot with picked-up weapon
    const def = WDEFS[pk.id];
    p.slots[p.activeSlot] = { id: pk.id, mag: def.magSize, reserve: Math.min(def.maxReserve, def.magSize * 2) };
    p.reloading = false;
    elReloadWrap.classList.remove('show');
    setZoom(false);
    equipViewmodel(pk.id);
    window.FirefightAudio.playPickup();
    addFeed('Equipped ' + def.name);

    scene.remove(pk.mesh);
    game.pickups.splice(idx, 1);
    if (oldSlot) spawnPickup(oldSlot.id, p.pos);
  }

  // Draw Halo Motion Tracker Radar
  function drawRadar() {
    const ctx = radarCtx;
    const w = radarCanvas.width;
    const r = w / 2;
    ctx.clearRect(0, 0, w, w);

    // Concentric rings
    ctx.strokeStyle = 'rgba(75, 227, 255, 0.25)';
    ctx.lineWidth = 1;
    for (const rad of [r * 0.35, r * 0.68, r * 0.96]) {
      ctx.beginPath(); ctx.arc(r, r, rad, 0, Math.PI * 2); ctx.stroke();
    }
    // Forward FOV cone
    ctx.fillStyle = 'rgba(75, 227, 255, 0.1)';
    ctx.beginPath(); ctx.moveTo(r, r); ctx.arc(r, r, r * 0.95, -Math.PI * 0.72, -Math.PI * 0.28); ctx.closePath(); ctx.fill();

    const p = game.player;
    const scale = (r * 0.9) / 55; // 55m radar range
    const cosY = Math.cos(p.yaw);
    const sinY = Math.sin(p.yaw);

    const project = (wx, wz) => {
      const dx = wx - p.pos.x;
      const dz = wz - p.pos.z;
      // Rotate into player camera-forward space
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      let px = rx * scale;
      let py = rz * scale;
      const dist = Math.hypot(px, py);
      if (dist > r - 6) {
        px = (px / dist) * (r - 6);
        py = (py / dist) * (r - 6);
      }
      return [r + px, r + py];
    };

    // Friendly AI Spartans (cyan-green)
    ctx.fillStyle = '#4dff9e';
    for (const al of game.allies) {
      if (!al.alive) continue;
      const [x, y] = project(al.pos.x, al.pos.z);
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // Enemy Robots (red dots; Flying Drones as amber/red diamonds)
    for (const e of game.enemies) {
      if (!e.alive) continue;
      const [x, y] = project(e.pos.x, e.pos.z);
      ctx.fillStyle = e.kind === 'drone' ? '#ffb84d' : '#ff3b4e';
      if (e.kind === 'drone') {
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3.2, -3.2, 6.4, 6.4);
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(x, y, e.kind === 'medium' ? 3.5 : 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Player center pip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(r, r, 3.5, 0, Math.PI * 2); ctx.fill();
  }

  function updateScoreboard() {
    elScoreMeta.textContent =
      'Wave ' + game.wave + '  •  Difficulty: ' + DIFFS[game.config.difficulty].label +
      '  •  Server Slots: 1 / ' + game.config.maxPlayers + ' (+' + game.config.friendlyAi + ' Friendly AI)';
    let html = `<tr><td><b>YOU (SPARTAN)</b></td><td>${game.player.kills}</td><td>${game.player.deaths}</td><td>${game.player.score}</td><td>ACTIVE</td></tr>`;
    for (const al of game.allies) {
      html += `<tr><td>${al.name} (AI)</td><td>${al.kills}</td><td>${al.deaths}</td><td>${al.kills * 150}</td><td>${al.alive ? Math.round(al.shield) + ' SHD / ' + Math.round(al.health) + ' HP' : 'DOWNED'}</td></tr>`;
    }
    elScoreBody.innerHTML = html;
  }

  // ===== INPUT & UI EVENT BINDINGS =====
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  document.addEventListener('pointerlockchange', () => {
    const locked = (document.pointerLockElement === canvas);
    const wasLocked = game.input.pointerLocked;
    game.input.pointerLocked = locked;
    const elLockHint = document.getElementById('lock-hint');
    if (locked) {
      game.input.wasEverLocked = true;
      if (elLockHint) elLockHint.classList.remove('show');
      elClickLock.classList.remove('show');
    } else if (game.state === 'playing' && wasLocked) {
      // Only auto-pause when user explicitly exited an active pointer lock with Esc
      game.state = 'paused';
      elPause.classList.add('show');
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (game.state !== 'playing') return;
    const sens = game.config.sensitivity * (game.player.zoomed ? 0.35 : 1.0);
    const ySign = game.config.invertY ? 1 : -1;
    if (game.input.pointerLocked) {
      game.player.yaw -= e.movementX * sens;
      game.player.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, game.player.pitch + e.movementY * sens * ySign));
    } else if (game.input.dragLook) {
      const dx = e.clientX - game.input.lastMouseX;
      const dy = e.clientY - game.input.lastMouseY;
      game.input.lastMouseX = e.clientX;
      game.input.lastMouseY = e.clientY;
      game.player.yaw -= dx * sens * 1.4;
      game.player.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, game.player.pitch + dy * sens * 1.4 * ySign));
    }
  });

  window.addEventListener('mousedown', (e) => {
    if (game.state !== 'playing') return;
    if (e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#touch-controls'))) return;
    if (!game.input.pointerLocked && !game.input.isTouchDevice) {
      requestPointerLock();
      game.input.dragLook = true;
      game.input.lastMouseX = e.clientX;
      game.input.lastMouseY = e.clientY;
    }
    if (e.button === 0) {
      game.input.mouseDown = true;
      firePlayerWeapon();
    } else if (e.button === 2) {
      setZoom(!game.player.zoomed);
    }
  });

  window.addEventListener('mouseup', (e) => {
    game.input.dragLook = false;
    if (e.button === 0) {
      game.input.mouseDown = false;
      game.input.triggerReleased = true;
    }
  });

  window.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('wheel', (e) => {
    if (game.state !== 'playing' || !game.input.pointerLocked) return;
    if (Math.abs(e.deltaY) > 4) switchWeapon();
  });

  window.addEventListener('keydown', (e) => {
    game.input.keys[e.code] = true;
    if (e.code === 'Tab' && game.state === 'playing') {
      e.preventDefault();
      updateScoreboard();
      elScoreboard.classList.add('show');
    }
    if (e.code === 'Escape') {
      if (game.state === 'playing') {
        game.state = 'paused';
        elPause.classList.add('show');
      } else if (game.state === 'paused') {
        game.state = 'playing';
        elPause.classList.remove('show');
        requestPointerLock();
      }
      return;
    }
    if (game.state !== 'playing') return;
    if (e.code === 'KeyR') startReload();
    else if (e.code === 'KeyQ') switchWeapon();
    else if (e.code === 'Digit1') switchWeapon(0);
    else if (e.code === 'Digit2') switchWeapon(1);
    else if (e.code === 'KeyE') swapPickup();
    else if (e.code === 'KeyF') performMelee();
    else if (e.code === 'KeyM') {
      window.FirefightAudio.toggleMute();
      updateWeaponHUD();
    } else if (e.code === 'Space' && game.player.onGround) {
      game.player.vel.y = 8.9;
      game.player.onGround = false;
    }
  });

  window.addEventListener('keyup', (e) => {
    game.input.keys[e.code] = false;
    if (e.code === 'Tab') elScoreboard.classList.remove('show');
  });

  // Wire up Match Setup & Armor Customizer UI
  function bindMenuControls() {
    const elEnemyCount = document.getElementById('cfg-enemies');
    const elEnemyVal = document.getElementById('val-enemies');
    elEnemyCount.addEventListener('input', () => {
      game.config.enemyCount = parseInt(elEnemyCount.value, 10);
      elEnemyVal.textContent = game.config.enemyCount;
    });

    const elDiff = document.getElementById('cfg-difficulty');
    const elDiffNote = document.getElementById('diff-note');
    const updateDiffNote = () => {
      const d = DIFFS[elDiff.value];
      elDiffNote.textContent = `Medium Trooper Robot HP: ${d.mediumHp} (no shield) • Small Bot: 50 HP • Drone: 175 HP`;
    };
    elDiff.addEventListener('change', () => { game.config.difficulty = elDiff.value; updateDiffNote(); });
    updateDiffNote();

    const elMaxP = document.getElementById('cfg-maxplayers');
    const elMaxPVal = document.getElementById('val-maxplayers');
    elMaxP.addEventListener('input', () => {
      game.config.maxPlayers = parseInt(elMaxP.value, 10);
      elMaxPVal.textContent = game.config.maxPlayers + ' Players';
    });

    const elAi = document.getElementById('cfg-ai');
    const elAiVal = document.getElementById('val-ai');
    elAi.addEventListener('input', () => {
      game.config.friendlyAi = parseInt(elAi.value, 10);
      elAiVal.textContent = game.config.friendlyAi + ' AI';
    });

    // Armor pieces
    for (const [id, key] of [['arm-helmet', 'helmet'], ['arm-chest', 'chest'], ['arm-shoulders', 'shoulders']]) {
      document.getElementById(id).addEventListener('change', (e) => {
        game.config.armor[key] = e.target.value;
        rebuildPreviewSpartan();
      });
    }

    // Color swatches + pickers
    function setupColorRow(rowId, pickerId, armorKey) {
      const row = document.getElementById(rowId);
      const picker = document.getElementById(pickerId);
      row.querySelectorAll('.swatch').forEach(sw => {
        sw.addEventListener('click', () => {
          row.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
          sw.classList.add('active');
          game.config.armor[armorKey] = sw.dataset.color;
          picker.value = sw.dataset.color;
          rebuildPreviewSpartan();
        });
      });
      picker.addEventListener('input', () => {
        row.querySelectorAll('.swatch').forEach(s => s.classList.remove('active'));
        game.config.armor[armorKey] = picker.value;
        rebuildPreviewSpartan();
      });
    }
    setupColorRow('swatches-primary', 'pick-primary', 'primaryColor');
    setupColorRow('swatches-secondary', 'pick-secondary', 'secondaryColor');
    setupColorRow('swatches-visor', 'pick-visor', 'visorColor');

    document.getElementById('btn-launch').addEventListener('click', startMatch);
    document.getElementById('btn-resume').addEventListener('click', () => {
      game.state = 'playing';
      elPause.classList.remove('show');
      requestPointerLock();
    });
    document.getElementById('btn-restart').addEventListener('click', startMatch);
    document.getElementById('btn-retry').addEventListener('click', startMatch);
    const goMenu = () => {
      clearMatchEntities();
      game.state = 'menu';
      previewAnchor.visible = true;
      elHud.classList.add('hidden');
      elPause.classList.remove('show');
      elGameOver.classList.remove('show');
      elMenu.classList.remove('hidden');
    };
    document.getElementById('btn-back-menu').addEventListener('click', goMenu);
    document.getElementById('btn-gameover-menu').addEventListener('click', goMenu);

    const elSens = document.getElementById('cfg-sens');
    elSens.addEventListener('input', () => {
      game.config.sensitivity = parseFloat(elSens.value) * 0.001;
    });
    document.getElementById('cfg-invert').addEventListener('change', (e) => {
      game.config.invertY = e.target.checked;
    });
  }
  bindMenuControls();

  // HUD Pause Button & On-Screen Touch Controls (iPhone / Android / Tablet)
  (function bindTouchAndHudControls() {
    const btnHudPause = document.getElementById('btn-hud-pause');
    if (btnHudPause) {
      btnHudPause.addEventListener('click', () => {
        if (game.state === 'playing') {
          game.state = 'paused';
          elPause.classList.add('show');
        }
      });
    }

    const joyZone = document.getElementById('touch-joy-zone');
    const joyKnob = document.getElementById('touch-joy-knob');
    let joyTouchId = null;
    if (joyZone && joyKnob) {
      const updateJoy = (touch) => {
        const rect = joyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.38;
        let dx = touch.clientX - cx;
        let dy = touch.clientY - cy;
        const d = Math.hypot(dx, dy);
        if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
        joyKnob.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
        game.input.joyX = dx / maxR;
        game.input.joyY = dy / maxR;
      };
      joyZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (joyTouchId === null && e.changedTouches.length > 0) {
          joyTouchId = e.changedTouches[0].identifier;
          updateJoy(e.changedTouches[0]);
        }
      }, { passive: false });
      joyZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === joyTouchId) updateJoy(t);
        }
      }, { passive: false });
      const endJoy = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === joyTouchId) {
            joyTouchId = null;
            game.input.joyX = 0;
            game.input.joyY = 0;
            joyKnob.style.transform = 'translate(0px, 0px)';
          }
        }
      };
      joyZone.addEventListener('touchend', endJoy);
      joyZone.addEventListener('touchcancel', endJoy);
    }

    const lookZone = document.getElementById('touch-look-zone');
    let lookTouchId = null, lastLX = 0, lastLY = 0;
    if (lookZone) {
      lookZone.addEventListener('touchstart', (e) => {
        if (e.target && e.target.closest && e.target.closest('.tbtn')) return;
        e.preventDefault();
        if (lookTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          lookTouchId = t.identifier;
          lastLX = t.clientX;
          lastLY = t.clientY;
        }
      }, { passive: false });
      lookZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId && game.state === 'playing') {
            const dx = t.clientX - lastLX;
            const dy = t.clientY - lastLY;
            lastLX = t.clientX;
            lastLY = t.clientY;
            const sens = 0.0055 * (game.player.zoomed ? 0.35 : 1.0);
            game.player.yaw -= dx * sens;
            game.player.pitch = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, game.player.pitch - dy * sens));
          }
        }
      }, { passive: false });
      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === lookTouchId) lookTouchId = null;
        }
      };
      lookZone.addEventListener('touchend', endLook);
      lookZone.addEventListener('touchcancel', endLook);
    }

    const bindTouchBtn = (id, onDown, onUp) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => { e.preventDefault(); el.classList.add('pressed'); onDown(); }, { passive: false });
      el.addEventListener('touchend', (e) => { e.preventDefault(); el.classList.remove('pressed'); if (onUp) onUp(); }, { passive: false });
      el.addEventListener('touchcancel', () => { el.classList.remove('pressed'); if (onUp) onUp(); });
    };

    bindTouchBtn('tbtn-fire', () => {
      game.input.mouseDown = true;
      firePlayerWeapon();
    }, () => {
      game.input.mouseDown = false;
      game.input.triggerReleased = true;
    });
    bindTouchBtn('tbtn-scope', () => setZoom(!game.player.zoomed));
    bindTouchBtn('tbtn-jump', () => {
      if (game.player.onGround) { game.player.vel.y = 8.9; game.player.onGround = false; }
    });
    bindTouchBtn('tbtn-reload', () => startReload());
    bindTouchBtn('tbtn-swap', () => switchWeapon());
    bindTouchBtn('tbtn-pickup', () => swapPickup());
  })();

  // ===== MAIN 120HZ-READY ANIMATION LOOP =====
  let lastTime = performance.now();

  function tick(now) {
    requestAnimationFrame(tick);
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    // FPS Counter
    game.fpsFrames++;
    game.fpsAccum += rawDt;
    if (game.fpsAccum >= 0.4) {
      game.fpsDisplay = Math.round(game.fpsFrames / game.fpsAccum);
      game.fpsFrames = 0;
      game.fpsAccum = 0;
    }

    if (game.state === 'menu') {
      if (previewSpartan) previewSpartan.rotation.y += dt * 0.55;
      camera.fov = 48;
      camera.updateProjectionMatrix();
      camera.position.set(0, previewGroundY + 1.48, -60.2);
      camera.lookAt(0, previewGroundY + 1.12, -64);
      renderer.render(scene, camera);
      return;
    }

    if (game.state === 'playing') {
      updatePlaying(dt);
    }

    renderer.render(scene, camera);
  }

  function updatePlaying(dt) {
    const p = game.player;
    const keys = game.input.keys;

    // Crouch & Eye Height
    p.crouching = !!(keys['ControlLeft'] || keys['ControlRight'] || keys['KeyC']);
    const targetEye = p.crouching ? 1.12 : 1.72;
    p.eyeHeight = THREE.MathUtils.lerp(p.eyeHeight, targetEye, Math.min(1, dt * 14));

    // WASD Movement
    const forward = new THREE.Vector3(-Math.sin(p.yaw), 0, -Math.cos(p.yaw));
    const right = new THREE.Vector3(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    const wish = new THREE.Vector3();
    if (keys['KeyW']) wish.add(forward);
    if (keys['KeyS']) wish.sub(forward);
    if (keys['KeyD']) wish.add(right);
    if (keys['KeyA']) wish.sub(right);
    if (Math.abs(game.input.joyY) > 0.08) wish.addScaledVector(forward, -game.input.joyY);
    if (Math.abs(game.input.joyX) > 0.08) wish.addScaledVector(right, game.input.joyX);

    const sprinting = !!(keys['ShiftLeft'] || keys['ShiftRight']) && !p.crouching && !p.zoomed && keys['KeyW'];
    const moveSpeed = p.crouching ? 4.4 : sprinting ? 10.6 : 7.6;

    if (wish.lengthSq() > 0.001) {
      wish.normalize();
      p.pos.x += wish.x * moveSpeed * dt;
      p.pos.z += wish.z * moveSpeed * dt;
      if (p.onGround) p.bobPhase += dt * (sprinting ? 13 : 9);
    }

    // Gravity & Ground/Ramp/Roof Snap
    p.vel.y -= 23.5 * dt;
    p.pos.y += p.vel.y * dt;

    world.resolveHorizontalCollision(p.pos, 0.52, p.pos.y);
    const groundY = world.getSurfaceHeight(p.pos.x, p.pos.z, p.pos.y);
    if (p.pos.y <= groundY) {
      p.pos.y = groundY;
      p.vel.y = 0;
      p.onGround = true;
    } else if (p.pos.y - groundY < 0.35 && p.vel.y <= 0 && p.onGround) {
      // Stick smoothly when walking down ramps/hills
      p.pos.y = groundY;
      p.vel.y = 0;
    } else {
      p.onGround = false;
    }

    // Camera Transform & Smooth Zoom FOV
    const slot = p.slots[p.activeSlot];
    const targetFov = (p.zoomed && slot) ? WDEFS[slot.id].zoomFov : 75;
    if (Math.abs(camera.fov - targetFov) > 0.1) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 16));
      camera.updateProjectionMatrix();
    }

    const bobY = p.onGround && wish.lengthSq() > 0.01 ? Math.sin(p.bobPhase) * 0.045 : 0;
    camera.position.set(p.pos.x, p.pos.y + p.eyeHeight + bobY, p.pos.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = p.yaw;
    camera.rotation.x = p.pitch;

    // Viewmodel recoil, bob & melee lunge
    p.recoilOffset = THREE.MathUtils.lerp(p.recoilOffset, 0, Math.min(1, dt * 14));
    if (p.meleeCooldown > 0) p.meleeCooldown -= dt;
    if (p.meleeAnim > 0) p.meleeAnim = Math.max(0, p.meleeAnim - dt);
    if (activeViewmodel) {
      const meleeThrust = p.meleeAnim > 0 ? Math.sin((p.meleeAnim / 0.22) * Math.PI) * 0.32 : 0;
      activeViewmodel.position.set(
        (p.zoomed ? 0.06 : 0.24) + Math.cos(p.bobPhase * 0.5) * 0.008,
        (p.zoomed ? -0.17 : -0.22) + Math.abs(Math.sin(p.bobPhase * 0.5)) * 0.012 - (p.reloading ? 0.12 : 0),
        -0.44 + p.recoilOffset - meleeThrust
      );
      activeViewmodel.rotation.x = p.recoilOffset * 1.4 - (p.reloading ? 0.35 : 0);
    }

    // Firing & Reloading
    if (p.fireCooldown > 0) p.fireCooldown -= dt;
    if (p.reloading && slot) {
      p.reloadTimer -= dt;
      const def = WDEFS[slot.id];
      const pct = Math.max(0, Math.min(100, (1 - p.reloadTimer / def.reloadTime) * 100));
      elReloadFill.style.width = pct + '%';
      if (p.reloadTimer <= 0) {
        const needed = def.magSize - slot.mag;
        const take = Math.min(needed, slot.reserve);
        slot.mag += take;
        slot.reserve -= take;
        p.reloading = false;
        elReloadWrap.classList.remove('show');
        updateWeaponHUD();
      }
    } else if (game.input.mouseDown && slot && WDEFS[slot.id].auto) {
      firePlayerWeapon();
    }

    // Player Rechargeable Shield (4.5s delay, 30/s recharge)
    if (p.shieldDelay > 0) {
      p.shieldDelay -= dt;
      if (p.shield <= 0) window.FirefightAudio.playLowShieldBeep();
    } else if (p.shield < p.maxShield) {
      if (!p.recharging) {
        p.recharging = true;
        window.FirefightAudio.playShieldRecharge();
      }
      p.shield = Math.min(p.maxShield, p.shield + 30 * dt);
      if (p.shield >= p.maxShield) p.recharging = false;
    }

    // Update Enemies
    let livingEnemies = 0;
    const enemyCallbacks = {
      cameraPos: camera.position,
      onDroneAlert: (count) => {
        game.alertBannerTimer = 4.2;
        window.FirefightAudio.playDroneAlert();
        addFeed('Drone Alert! ' + count + ' hostiles converging on your position');
      },
      onEnemyFire: (bot, muzzle, endPt, didHit, targetRef, dmg) => {
        tracers.spawn(muzzle, endPt, 0xff4c5b, bot.weaponId === 'sniper');
        const dist = bot.pos.distanceTo(p.pos);
        if (dist < 65) window.FirefightAudio.playWeapon(bot.weaponId, Math.max(0.06, 0.35 * (1 - dist / 65)));
        if (didHit) {
          if (targetRef) targetRef.takeDamage(dmg);
          else damagePlayer(dmg);
        }
      },
    };

    for (let i = 0; i < game.enemies.length; i++) {
      const e = game.enemies[i];
      if (!e.alive) continue;
      livingEnemies++;
      e.update(dt, world, p.pos, game.allies, game.enemies, enemyCallbacks);
    }

    // Update Friendly AI Spartans
    let livingAllies = 0;
    for (let i = 0; i < game.allies.length; i++) {
      const al = game.allies[i];
      if (al.alive) livingAllies++;
      al.update(dt, world, p.pos, game.enemies, (ally, enemy, muzzle, targetPt, hit, dmg) => {
        tracers.spawn(muzzle, targetPt, 0x4dff9e, false);
        if (hit && enemy.alive) {
          const killed = enemy.takeDamage(dmg);
          if (killed) {
            ally.kills++;
            scene.remove(enemy.mesh);
            spawnPickup(enemy.weaponId, enemy.pos);
            addFeed(ally.name + ' eliminated a hostile');
          }
        }
      });
    }

    // Wave Progression
    if (livingEnemies === 0) {
      if (game.waveIntermission <= 0) {
        game.waveIntermission = 4.5;
        p.score += 500 * game.wave;
        p.health = 100;
        p.shield = 100;
        window.FirefightAudio.playWaveClear();
        showWaveBanner('WAVE ' + game.wave + ' CLEARED!', 'NEXT WAVE IN 4 SECONDS • VITALS RESTORED');
      } else {
        game.waveIntermission -= dt;
        if (game.waveIntermission <= 0) {
          game.wave++;
          spawnWave(game.wave);
        }
      }
    }

    // Update Pickups & Tracers
    updatePickups(dt);
    tracers.update(dt);

    // Update HUD Elements
    elShieldBar.style.width = Math.max(0, p.shield) + '%';
    elShieldBar.classList.toggle('low', p.shield < 28);
    elShieldBar.classList.toggle('recharging', p.recharging);
    elHealthBar.style.width = Math.max(0, p.health) + '%';
    elHealthBar.classList.toggle('critical', p.health < 35);
    elVitalsText.textContent = 'SHIELD ' + Math.round(p.shield) + '  |  HEALTH ' + Math.round(p.health);

    elWaveTitle.textContent = 'WAVE ' + game.wave + ' • ' + DIFFS[game.config.difficulty].label.toUpperCase();
    elWaveSub.textContent = 'HOSTILES: ' + livingEnemies + '  •  SCORE: ' + p.score;
    elPerfStats.textContent =
      game.fpsDisplay + ' FPS  •  ' + Math.round(window.innerWidth * renderer.getPixelRatio()) + 'x' +
      Math.round(window.innerHeight * renderer.getPixelRatio()) + '  •  SLOTS 1/' + game.config.maxPlayers;

    if (game.config.friendlyAi > 0) {
      elSquadBox.style.display = 'block';
      elSquadBox.textContent = 'FRIENDLY AI SQUAD: ' + livingAllies + ' / ' + game.config.friendlyAi + ' ACTIVE';
    } else {
      elSquadBox.style.display = 'none';
    }

    // Vignettes, Hitmarker & Drone Alert Banner
    if (game.damageFlash > 0) game.damageFlash = Math.max(0, game.damageFlash - dt * 1.4);
    elDmgVignette.style.opacity = String(game.damageFlash);
    if (game.shieldFlash > 0) game.shieldFlash = Math.max(0, game.shieldFlash - dt * 1.6);
    elShieldFlash.style.opacity = String(game.shieldFlash);

    if (game.hitmarkerTimer > 0) {
      game.hitmarkerTimer -= dt;
      if (game.hitmarkerTimer <= 0) elHitmarker.style.opacity = '0';
    }
    if (game.alertBannerTimer > 0) {
      game.alertBannerTimer -= dt;
      elAlertBanner.classList.toggle('show', game.alertBannerTimer > 0);
    }

    drawRadar();
  }

  requestAnimationFrame(tick);
})();
