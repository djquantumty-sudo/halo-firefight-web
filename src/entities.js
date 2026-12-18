/* Spartan Customizer Mesh Builder, Robot Enemies (Small, Medium, Flying Drone) & Friendly AI */
(function () {
  const DIFFICULTY_CONFIG = {
    easy:      { label: 'Easy',      mediumHp: 150, dmgMult: 0.70, accMult: 0.72, fireMult: 0.80 },
    normal:    { label: 'Normal',    mediumHp: 200, dmgMult: 1.00, accMult: 1.00, fireMult: 1.00 },
    heroic:    { label: 'Heroic',    mediumHp: 250, dmgMult: 1.28, accMult: 1.22, fireMult: 1.15 },
    legendary: { label: 'Legendary', mediumHp: 300, dmgMult: 1.62, accMult: 1.45, fireMult: 1.32 },
  };

  // Builds a Halo-style Super Soldier (Spartan) 3D model for both the Menu Customizer and Friendly AI
  function buildSpartanMesh(cfg) {
    const group = new THREE.Group();
    const priMat = new THREE.MeshStandardMaterial({ color: cfg.primaryColor || '#3c6e47', roughness: 0.38, metalness: 0.52 });
    const secMat = new THREE.MeshStandardMaterial({ color: cfg.secondaryColor || '#1f2833', roughness: 0.55, metalness: 0.45 });
    const underMat = new THREE.MeshStandardMaterial({ color: 0x151920, roughness: 0.8, metalness: 0.25 });
    const visorMat = new THREE.MeshStandardMaterial({
      color: cfg.visorColor || '#ffb833',
      emissive: cfg.visorColor || '#ffb833',
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.92,
    });

    // Legs & Boots
    for (let s of [-1, 1]) {
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.24), priMat);
      thigh.position.set(s * 0.16, 0.68, 0);
      thigh.castShadow = true;
      group.add(thigh);

      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.46, 0.26), priMat);
      shin.position.set(s * 0.16, 0.24, 0.02);
      shin.castShadow = true;
      group.add(shin);

      const knee = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.12), secMat);
      knee.position.set(s * 0.16, 0.46, 0.13);
      group.add(knee);
    }

    // Pelvis / Undersuit waist
    const waist = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.28), underMat);
    waist.position.set(0, 0.96, 0);
    group.add(waist);

    // Chest Armor (varies by style)
    const chestStyle = cfg.chest || 'mjolnir';
    const chestW = chestStyle === 'commando' ? 0.60 : 0.54;
    const chestD = chestStyle === 'tactical' ? 0.38 : 0.34;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(chestW, 0.56, chestD), priMat);
    torso.position.set(0, 1.34, 0);
    torso.castShadow = true;
    group.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(chestW * 0.78, 0.32, 0.09), secMat);
    chestPlate.position.set(0, 1.39, chestD * 0.5 + 0.02);
    group.add(chestPlate);

    if (chestStyle === 'tactical') {
      // Tactical ammo pouches across chest
      for (let i = -1; i <= 1; i++) {
        const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.08), underMat);
        pouch.position.set(i * 0.14, 1.24, chestD * 0.5 + 0.05);
        group.add(pouch);
      }
    } else if (chestStyle === 'commando') {
      const collar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.36), secMat);
      collar.position.set(0, 1.62, 0);
      group.add(collar);
    }

    // Backpack power core
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 0.18), secMat);
    pack.position.set(0, 1.36, -0.22);
    group.add(pack);

    // Shoulders & Arms
    const shStyle = cfg.shoulders || 'cqc';
    const shSize = shStyle === 'heavy' ? [0.28, 0.30, 0.32] : shStyle === 'security' ? [0.24, 0.24, 0.26] : [0.20, 0.22, 0.24];
    for (let s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(shSize[0], shSize[1], shSize[2]), priMat);
      pauldron.position.set(s * 0.39, 1.5, 0);
      pauldron.rotation.z = -s * 0.18;
      pauldron.castShadow = true;
      group.add(pauldron);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.52, 0.17), underMat);
      arm.position.set(s * 0.38, 1.18, 0.08);
      arm.rotation.x = -0.35;
      group.add(arm);

      const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.19), secMat);
      gauntlet.position.set(s * 0.36, 1.05, 0.22);
      gauntlet.rotation.x = -0.7;
      group.add(gauntlet);
    }

    // Helmet (varies by style)
    const helmGroup = new THREE.Group();
    helmGroup.position.set(0, 1.78, 0.02);
    const hStyle = cfg.helmet || 'markvi';

    if (hStyle === 'eva') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), priMat);
      helmGroup.add(dome);
      const visor = new THREE.Mesh(new THREE.SphereGeometry(0.195, 16, 14, -Math.PI * 0.4, Math.PI * 0.8, Math.PI * 0.2, Math.PI * 0.55), visorMat);
      visor.position.set(0, 0.01, 0.045);
      visor.rotation.y = Math.PI / 2;
      helmGroup.add(visor);
    } else if (hStyle === 'recon') {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.38), priMat);
      helmGroup.add(shell);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.11, 0.08), visorMat);
      visor.position.set(0, 0.02, 0.17);
      helmGroup.add(visor);
      const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.34), secMat);
      crest.position.set(0, 0.18, -0.02);
      helmGroup.add(crest);
    } else if (hStyle === 'odst') {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.35, 0.36), priMat);
      helmGroup.add(shell);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.18, 0.08), visorMat);
      visor.position.set(0, 0.03, 0.16);
      helmGroup.add(visor);
    } else {
      // Classic Mark VI Spartan Helmet
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.33, 0.38), priMat);
      helmGroup.add(shell);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.16), priMat);
      brim.position.set(0, 0.13, 0.16);
      brim.rotation.x = 0.22;
      helmGroup.add(brim);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), visorMat);
      visor.position.set(0, 0.02, 0.17);
      helmGroup.add(visor);
      const chin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.14), secMat);
      chin.position.set(0, -0.11, 0.14);
      helmGroup.add(chin);
    }
    group.add(helmGroup);

    // Held Assault Rifle prop
    if (window.FirefightWeapons) {
      const rifle = window.FirefightWeapons.buildWeaponModel('ar', false);
      rifle.position.set(0.24, 1.16, 0.44);
      rifle.rotation.y = Math.PI;
      group.add(rifle);
    }

    return group;
  }

  // Builds Robot Enemy 3D meshes for Small (50HP), Medium (200HP base), and Flying Drone (175HP)
  function buildRobotMesh(kind, weaponId) {
    const group = new THREE.Group();
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2b3d });
    const armorMat = new THREE.MeshStandardMaterial({
      color: kind === 'small' ? 0x5c6670 : kind === 'drone' ? 0x3b3048 : 0x434a54,
      roughness: 0.35,
      metalness: 0.78,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: kind === 'small' ? 0xd96b27 : kind === 'drone' ? 0xc92a42 : 0x9e2a2b,
      roughness: 0.45,
      metalness: 0.5,
    });

    if (kind === 'small') {
      // Compact agile Swarm Robot (~1.15m tall)
      const body = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 1), armorMat);
      body.position.set(0, 0.72, 0);
      body.castShadow = true;
      group.add(body);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.42), trimMat);
      cap.position.set(0, 1.0, 0);
      group.add(cap);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), eyeMat);
      eye.position.set(0, 0.78, 0.3);
      group.add(eye);

      for (let s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.55, 8), armorMat);
        leg.position.set(s * 0.22, 0.28, 0);
        group.add(leg);
      }
    } else if (kind === 'drone') {
      // Flying Recon/Alert Robot Drone
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), armorMat);
      core.scale.set(1.25, 0.75, 1.25);
      core.castShadow = true;
      group.add(core);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.08, 8, 20), trimMat);
      ring.rotation.x = Math.PI / 2;
      group.add(ring);
      group.userData.rotor = ring;

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), eyeMat);
      eye.position.set(0, -0.05, 0.48);
      group.add(eye);

      // Alert pulse ring (hidden until calling reinforcements)
      const pulse = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.25, 24),
        new THREE.MeshBasicMaterial({ color: 0xff2e44, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
      );
      pulse.rotation.x = Math.PI / 2;
      group.add(pulse);
      group.userData.alertRing = pulse;
    } else {
      // Medium Trooper Robot (player-sized ~1.95m tall)
      for (let s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.24), armorMat);
        leg.position.set(s * 0.18, 0.45, 0);
        leg.castShadow = true;
        group.add(leg);
      }
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.66, 0.36), armorMat);
      torso.position.set(0, 1.26, 0);
      torso.castShadow = true;
      group.add(torso);

      const chest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.4), trimMat);
      chest.position.set(0, 1.32, 0);
      group.add(chest);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.34), armorMat);
      head.position.set(0, 1.78, 0);
      head.castShadow = true;
      group.add(head);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.08), eyeMat);
      visor.position.set(0, 1.79, 0.16);
      group.add(visor);

      for (let s of [-1, 1]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.26), trimMat);
        sh.position.set(s * 0.4, 1.48, 0);
        group.add(sh);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), armorMat);
        arm.position.set(s * 0.4, 1.12, 0.12);
        arm.rotation.x = -0.5;
        group.add(arm);
      }
    }

    // Attach visible weapon model
    if (window.FirefightWeapons && weaponId) {
      const wMesh = window.FirefightWeapons.buildWeaponModel(weaponId, false);
      if (kind === 'drone') {
        wMesh.position.set(0, -0.35, 0.3);
      } else if (kind === 'small') {
        wMesh.position.set(0.26, 0.72, 0.26);
        wMesh.scale.setScalar(0.8);
      } else {
        wMesh.position.set(0.32, 1.18, 0.42);
      }
      wMesh.rotation.y = Math.PI;
      group.add(wMesh);
    }

    // World-space mini health bar above enemy
    const hbBg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.11),
      new THREE.MeshBasicMaterial({ color: 0x09111a, side: THREE.DoubleSide })
    );
    const hbFill = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.075),
      new THREE.MeshBasicMaterial({ color: 0xff3b4e, side: THREE.DoubleSide })
    );
    hbFill.position.z = 0.005;
    hbBg.add(hbFill);
    hbBg.position.y = kind === 'small' ? 1.42 : kind === 'drone' ? 0.95 : 2.28;
    hbBg.visible = false;
    group.add(hbBg);
    group.userData.hbBg = hbBg;
    group.userData.hbFill = hbFill;

    return group;
  }

  class EnemyRobot {
    constructor(kind, pos, difficultyKey, scene) {
      this.kind = kind; // 'small' | 'medium' | 'drone'
      this.diff = DIFFICULTY_CONFIG[difficultyKey] || DIFFICULTY_CONFIG.normal;
      this.alive = true;

      if (kind === 'small') {
        this.maxHp = 50;
        this.speed = 6.8;
        this.radius = 0.55;
        this.height = 1.18;
        this.weaponId = 'smg';
        this.scoreValue = 100;
      } else if (kind === 'drone') {
        this.maxHp = 175;
        this.speed = 7.4;
        this.radius = 0.85;
        this.height = 1.1;
        this.weaponId = Math.random() < 0.65 ? 'smg' : 'ar';
        this.scoreValue = 250;
      } else {
        this.maxHp = this.diff.mediumHp; // 200 on Normal, scales 150/200/250/300
        this.speed = 4.6;
        this.radius = 0.62;
        this.height = 1.98;
        const r = Math.random();
        this.weaponId = r < 0.52 ? 'ar' : r < 0.8 ? 'smg' : 'sniper';
        this.scoreValue = 200;
      }

      this.hp = this.maxHp;
      this.pos = pos.clone();
      this.hoverBase = 5.5 + Math.random() * 4.5;
      this.strafeDir = Math.random() < 0.5 ? -1 : 1;
      this.strafeTimer = 1.5 + Math.random() * 2;
      this.fireCooldown = 0.8 + Math.random() * 1.2;
      this.alertCooldown = 0;
      this.alertPulseTime = 0;
      this.convergeTarget = null;
      this.convergeTimer = 0;
      this.hitFlash = 0;

      this.mesh = buildRobotMesh(kind, this.weaponId);
      this.mesh.position.copy(this.pos);
      scene.add(this.mesh);
    }

    takeDamage(amount) {
      if (!this.alive) return false;
      this.hp -= amount;
      this.hitFlash = 0.1;
      const bg = this.mesh.userData.hbBg;
      const fill = this.mesh.userData.hbFill;
      if (bg && fill) {
        bg.visible = true;
        const pct = Math.max(0.01, this.hp / this.maxHp);
        fill.scale.x = pct;
        fill.position.x = -(1 - pct) * 0.45;
      }
      if (this.hp <= 0) {
        this.alive = false;
        return true;
      }
      return false;
    }

    update(dt, world, playerPos, allies, allEnemies, callbacks) {
      if (!this.alive) return;

      // Choose nearest living target (player or friendly AI)
      let targetPos = playerPos;
      let targetRef = null; // null = player
      let bestDist = this.pos.distanceTo(playerPos);

      for (let i = 0; i < allies.length; i++) {
        const al = allies[i];
        if (!al.alive) continue;
        const d = this.pos.distanceTo(al.pos);
        if (d < bestDist * 0.92) {
          bestDist = d;
          targetPos = al.pos;
          targetRef = al;
        }
      }

      // If alerted by a Drone, override target to converge on the player's alerted location
      if (this.convergeTimer > 0 && this.convergeTarget) {
        this.convergeTimer -= dt;
        if (bestDist > 18) {
          targetPos = this.convergeTarget;
        }
      }

      const toTarget = new THREE.Vector3().subVectors(targetPos, this.pos);
      const horizDist = Math.hypot(toTarget.x, toTarget.z);
      const yaw = Math.atan2(toTarget.x, toTarget.z);
      this.mesh.rotation.y = yaw;

      // Movement logic
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeDir *= -1;
        this.strafeTimer = 1.4 + Math.random() * 2.2;
      }

      const desiredDist = this.weaponId === 'sniper' ? 36 : this.kind === 'small' ? 9 : this.kind === 'drone' ? 22 : 17;
      const move = new THREE.Vector3();
      if (horizDist > desiredDist + 3) {
        move.x += Math.sin(yaw);
        move.z += Math.cos(yaw);
      } else if (horizDist < desiredDist - 4 && this.kind !== 'small') {
        move.x -= Math.sin(yaw) * 0.6;
        move.z -= Math.cos(yaw) * 0.6;
      }
      // Strafe perpendicular
      move.x += Math.cos(yaw) * this.strafeDir * 0.55;
      move.z -= Math.sin(yaw) * this.strafeDir * 0.55;

      if (move.lengthSq() > 0.001) {
        move.normalize();
        const spd = this.convergeTimer > 0 ? this.speed * 1.25 : this.speed;
        this.pos.x += move.x * spd * dt;
        this.pos.z += move.z * spd * dt;
      }

      if (this.kind === 'drone') {
        // Hover & bob above terrain
        const gY = world.getTerrainHeight(this.pos.x, this.pos.z);
        const bob = Math.sin(performance.now() * 0.003 + this.hoverBase) * 0.7;
        this.pos.y = THREE.MathUtils.lerp(this.pos.y, gY + this.hoverBase + bob, Math.min(1, dt * 3.5));
        this.pos.x = Math.max(-world.boundsX + 3, Math.min(world.boundsX - 3, this.pos.x));
        this.pos.z = Math.max(-world.boundsZ + 3, Math.min(world.boundsZ - 3, this.pos.z));
        if (this.mesh.userData.rotor) this.mesh.userData.rotor.rotation.z += dt * 7.5;

        // Drone Alert / Call Reinforcements ability!
        this.alertCooldown -= dt;
        const distToPlayer = this.pos.distanceTo(playerPos);
        if (this.alertCooldown <= 0 && distToPlayer < 68) {
          this.alertCooldown = 14.0;
          this.alertPulseTime = 1.6;
          let alertedCount = 0;
          for (let j = 0; j < allEnemies.length; j++) {
            const other = allEnemies[j];
            if (other !== this && other.alive && other.pos.distanceTo(this.pos) < 95) {
              other.convergeTarget = playerPos.clone();
              other.convergeTimer = 9.0;
              alertedCount++;
            }
          }
          if (callbacks.onDroneAlert) callbacks.onDroneAlert(alertedCount);
        }

        if (this.alertPulseTime > 0 && this.mesh.userData.alertRing) {
          this.alertPulseTime -= dt;
          const p = 1 - Math.max(0, this.alertPulseTime / 1.6);
          const ring = this.mesh.userData.alertRing;
          ring.scale.setScalar(1 + p * 10);
          ring.material.opacity = (1 - p) * 0.85;
        }
      } else {
        world.resolveHorizontalCollision(this.pos, this.radius, this.pos.y);
        this.pos.y = world.getSurfaceHeight(this.pos.x, this.pos.z, this.pos.y);
      }

      this.mesh.position.copy(this.pos);
      if (this.mesh.userData.hbBg && this.mesh.userData.hbBg.visible) {
        this.mesh.userData.hbBg.lookAt(callbacks.cameraPos);
      }

      // Firing logic (uses same weapon specs scaled by difficulty)
      this.fireCooldown -= dt;
      const maxFireRange = this.weaponId === 'sniper' ? 95 : this.weaponId === 'ar' ? 58 : 36;
      if (this.fireCooldown <= 0 && bestDist < maxFireRange) {
        const wDef = window.FirefightWeapons.DEFS[this.weaponId];
        const baseInterval = this.weaponId === 'smg' ? 0.14 : this.weaponId === 'ar' ? 0.24 : 1.75;
        this.fireCooldown = (baseInterval / this.diff.fireMult) * (0.85 + Math.random() * 0.35);

        const muzzle = this.pos.clone().add(new THREE.Vector3(0, this.kind === 'drone' ? -0.2 : this.height * 0.72, 0));
        const aimPos = targetPos.clone().add(new THREE.Vector3(0, targetRef ? 1.25 : 1.35, 0));
        // Spread based on difficulty & distance
        const hitChance = Math.min(0.82, (0.36 * this.diff.accMult) * (1 - bestDist / (maxFireRange * 1.35)));
        const didHit = Math.random() < hitChance;
        const endPt = aimPos.clone();
        if (!didHit) {
          endPt.x += (Math.random() - 0.5) * 3.2;
          endPt.y += (Math.random() - 0.5) * 2.0;
          endPt.z += (Math.random() - 0.5) * 3.2;
        }
        callbacks.onEnemyFire(this, muzzle, endPt, didHit, targetRef, wDef.damage * this.diff.dmgMult * 0.65);
      }
    }
  }

  // Friendly AI Spartan (100 Health + 100 Rechargeable Shield)
  class FriendlySpartan {
    constructor(index, pos, scene) {
      this.name = ['SPARTAN-052', 'SPARTAN-117B', 'SPARTAN-259', 'SPARTAN-312'][index % 4];
      this.maxHealth = 100;
      this.maxShield = 100;
      this.health = 100;
      this.shield = 100;
      this.shieldDelay = 0;
      this.alive = true;
      this.kills = 0;
      this.deaths = 0;
      this.pos = pos.clone();
      this.fireCooldown = 0.5;
      this.weaponId = index % 2 === 0 ? 'ar' : 'smg';

      const palettes = [
        { primaryColor: '#2f6d9e', secondaryColor: '#1d2733', visorColor: '#4be3ff', helmet: 'markvi', chest: 'mjolnir', shoulders: 'cqc' },
        { primaryColor: '#4a6b3d', secondaryColor: '#242c24', visorColor: '#ffb84d', helmet: 'recon', chest: 'tactical', shoulders: 'security' },
        { primaryColor: '#7a5a3a', secondaryColor: '#262320', visorColor: '#66ffd9', helmet: 'odst', chest: 'commando', shoulders: 'heavy' },
        { primaryColor: '#56647a', secondaryColor: '#1f2530', visorColor: '#ff7043', helmet: 'eva', chest: 'mjolnir', shoulders: 'security' },
      ];
      this.mesh = buildSpartanMesh(palettes[index % palettes.length]);
      this.mesh.position.copy(this.pos);
      scene.add(this.mesh);
    }

    takeDamage(dmg) {
      if (!this.alive) return;
      this.shieldDelay = 4.5;
      if (this.shield > 0) {
        const absorb = Math.min(this.shield, dmg);
        this.shield -= absorb;
        dmg -= absorb;
      }
      if (dmg > 0) this.health -= dmg;
      if (this.health <= 0) {
        this.health = 0;
        this.alive = false;
        this.deaths++;
        this.mesh.visible = false;
      }
    }

    respawn(pos) {
      this.alive = true;
      this.health = 100;
      this.shield = 100;
      this.shieldDelay = 0;
      this.pos.copy(pos);
      this.mesh.position.copy(pos);
      this.mesh.visible = true;
    }

    update(dt, world, playerPos, enemies, onAllyFire) {
      if (!this.alive) return;

      // Shield recharge
      if (this.shieldDelay > 0) this.shieldDelay -= dt;
      else if (this.shield < this.maxShield) this.shield = Math.min(this.maxShield, this.shield + 30 * dt);

      // Find closest living enemy
      let bestEnemy = null;
      let bestDist = 72;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive) continue;
        const d = this.pos.distanceTo(e.pos);
        if (d < bestDist) {
          bestDist = d;
          bestEnemy = e;
        }
      }

      // Regroup near player if far, otherwise engage
      const distPlayer = this.pos.distanceTo(playerPos);
      const move = new THREE.Vector3();
      if (distPlayer > 22) {
        move.subVectors(playerPos, this.pos);
        move.y = 0;
      } else if (bestEnemy && bestDist > 16) {
        move.subVectors(bestEnemy.pos, this.pos);
        move.y = 0;
      } else if (distPlayer < 4.5) {
        move.subVectors(this.pos, playerPos);
        move.y = 0;
      }

      if (move.lengthSq() > 0.25) {
        move.normalize();
        this.pos.x += move.x * 5.6 * dt;
        this.pos.z += move.z * 5.6 * dt;
      }

      world.resolveHorizontalCollision(this.pos, 0.6, this.pos.y);
      this.pos.y = world.getSurfaceHeight(this.pos.x, this.pos.z, this.pos.y);
      this.mesh.position.copy(this.pos);

      if (bestEnemy) {
        const dx = bestEnemy.pos.x - this.pos.x;
        const dz = bestEnemy.pos.z - this.pos.z;
        this.mesh.rotation.y = Math.atan2(dx, dz);

        this.fireCooldown -= dt;
        if (this.fireCooldown <= 0) {
          this.fireCooldown = this.weaponId === 'ar' ? 0.22 : 0.13;
          const wDef = window.FirefightWeapons.DEFS[this.weaponId];
          const muzzle = this.pos.clone().add(new THREE.Vector3(0, 1.38, 0));
          const targetPt = bestEnemy.pos.clone().add(new THREE.Vector3(0, bestEnemy.kind === 'drone' ? 0 : bestEnemy.height * 0.6, 0));
          const hit = Math.random() < 0.52;
          onAllyFire(this, bestEnemy, muzzle, targetPt, hit, wDef.damage);
        }
      } else if (move.lengthSq() > 0.01) {
        this.mesh.rotation.y = Math.atan2(move.x, move.z);
      }
    }
  }

  window.FirefightEntities = {
    DIFFICULTY_CONFIG,
    buildSpartanMesh,
    EnemyRobot,
    FriendlySpartan,
  };
})();
