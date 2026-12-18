/* Weapons Definitions, 3D Viewmodels, Pickups & Tracer Pool */
(function () {
  const WEAPON_DEFS = {
    smg: {
      id: 'smg',
      name: 'M7 Tactical SMG',
      shortName: 'SMG',
      rpm: 900,
      damage: 4,
      magSize: 60,
      maxReserve: 240,
      startReserve: 180,
      reloadTime: 1.45,
      auto: true,
      spread: 0.025,
      adsSpread: 0.013,
      range: 68,
      zoomFov: 60,
      recoilKick: 0.012,
      tracerColor: 0x6ceeff,
      accentHex: 0x4be3ff,
    },
    ar: {
      id: 'ar',
      name: 'MA5D Assault Rifle',
      shortName: 'Assault Rifle',
      rpm: 450,
      damage: 10,
      magSize: 36,
      maxReserve: 180,
      startReserve: 144,
      reloadTime: 1.8,
      auto: true,
      spread: 0.015,
      adsSpread: 0.007,
      range: 115,
      zoomFov: 54,
      recoilKick: 0.021,
      tracerColor: 0xffd27a,
      accentHex: 0xffb84d,
    },
    sniper: {
      id: 'sniper',
      name: 'SRS99 Sniper Rifle',
      shortName: 'Sniper Rifle',
      rpm: 110,
      damage: 75,
      magSize: 5,
      maxReserve: 25,
      startReserve: 15,
      reloadTime: 2.3,
      auto: false, // Semi-auto: player must click to fire each shot
      spread: 0.007,
      adsSpread: 0.0004,
      range: 260,
      zoomFov: 18,
      recoilKick: 0.072,
      tracerColor: 0xb8ffdf,
      accentHex: 0x4dff9e,
    },
  };

  function buildWeaponModel(weaponId, isPickup = false) {
    const g = new THREE.Group();
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222933, roughness: 0.42, metalness: 0.72 });
    const midMetal = new THREE.MeshStandardMaterial({ color: 0x3b4654, roughness: 0.48, metalness: 0.6 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x161a20, roughness: 0.85, metalness: 0.15 });
    const glowCyan = new THREE.MeshBasicMaterial({ color: 0x4be3ff });
    const glowAmber = new THREE.MeshBasicMaterial({ color: 0xffb84d });

    if (weaponId === 'smg') {
      // Compact SMG receiver
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.42), darkMetal);
      g.add(body);
      // Upper rail & iron sight
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.025, 0.34), midMetal);
      rail.position.set(0, 0.068, -0.02);
      g.add(rail);
      // Short barrel + compensator
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 10), midMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.015, -0.28);
      g.add(barrel);
      // Side-mounted 60-round horizontal magazine
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.28), midMetal);
      mag.position.set(-0.062, 0.01, -0.03);
      g.add(mag);
      // Rear pistol grip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.065), gripMat);
      grip.position.set(0, -0.1, 0.12);
      grip.rotation.x = 0.22;
      g.add(grip);
      // PROMINENT VERTICAL FOREGRIP (explicitly requested in spec)
      const foregripMount = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.08), midMetal);
      foregripMount.position.set(0, -0.062, -0.15);
      g.add(foregripMount);
      const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.145, 10), gripMat);
      foregrip.position.set(0, -0.135, -0.15);
      g.add(foregrip);
      const foregripBand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.018, 10), glowCyan);
      foregripBand.position.set(0, -0.135, -0.15);
      g.add(foregripBand);
      // Glowing cyan ammo strip
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.012, 0.07), glowCyan);
      strip.position.set(0, 0.084, 0.08);
      g.add(strip);
    } else if (weaponId === 'ar') {
      // Iconic Halo Bullpup Assault Rifle body
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.14, 0.68), darkMetal);
      g.add(body);
      // Sloped upper cowling / electronics shroud
      const cowling = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.075, 0.44), midMetal);
      cowling.position.set(0, 0.095, -0.04);
      g.add(cowling);
      const noseSlope = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.18), midMetal);
      noseSlope.position.set(0, 0.072, -0.3);
      noseSlope.rotation.x = 0.35;
      g.add(noseSlope);
      // Barrel & muzzle
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.24, 10), midMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.44);
      g.add(barrel);
      // Glowing digital ammo counter on top rear of shroud
      const screen = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.026, 0.065), glowCyan);
      screen.position.set(0, 0.136, 0.12);
      screen.rotation.x = -0.25;
      g.add(screen);
      // Grip & bullpup rear mag
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.14, 0.07), gripMat);
      grip.position.set(0, -0.11, 0.06);
      grip.rotation.x = 0.24;
      g.add(grip);
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.14, 0.085), darkMetal);
      mag.position.set(0, -0.11, 0.24);
      g.add(mag);
      // Side accent line
      const accent = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.012, 0.28), glowAmber);
      accent.position.set(0, 0.02, -0.08);
      g.add(accent);
    } else {
      // SRS99 Long-Range Sniper Rifle
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.72), darkMetal);
      g.add(body);
      // Long fluted sniper barrel + heavy muzzle brake
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.62, 10), midMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.64);
      g.add(barrel);
      const brake = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.1), darkMetal);
      brake.position.set(0, 0.02, -0.96);
      g.add(brake);
      // High-zoom tactical optical scope
      const scopeMount = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.18), darkMetal);
      scopeMount.position.set(0, 0.09, -0.06);
      g.add(scopeMount);
      const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.34, 12), midMetal);
      scopeTube.rotation.x = Math.PI / 2;
      scopeTube.position.set(0, 0.145, -0.06);
      g.add(scopeTube);
      const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.015, 12), glowCyan);
      scopeLens.rotation.x = Math.PI / 2;
      scopeLens.position.set(0, 0.145, -0.23);
      g.add(scopeLens);
      // 5-round box magazine
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.12, 0.11), midMetal);
      mag.position.set(0, -0.1, -0.06);
      g.add(mag);
      // Grip
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.065), gripMat);
      grip.position.set(0, -0.1, 0.16);
      grip.rotation.x = 0.25;
      g.add(grip);
    }

    if (isPickup) {
      const def = WEAPON_DEFS[weaponId];
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.62, 24),
        new THREE.MeshBasicMaterial({ color: def.accentHex, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.28;
      g.add(ring);
      g.scale.setScalar(1.35);
    }

    return g;
  }

  // Lightweight Tracer & Impact Spark FX Pool
  class TracerSystem {
    constructor(scene) {
      this.scene = scene;
      this.items = [];
      this.sparkGeo = new THREE.SphereGeometry(0.11, 6, 6);
    }

    spawn(start, end, colorHex, isHeavy = false) {
      const points = [start.clone(), end.clone()];
      const geo = new THREE.BufferGeometry().setFromPoints(points);
      const mat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: isHeavy ? 0.95 : 0.75,
      });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);

      const sparkMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 });
      const spark = new THREE.Mesh(this.sparkGeo, sparkMat);
      spark.position.copy(end);
      if (isHeavy) spark.scale.setScalar(1.8);
      this.scene.add(spark);

      this.items.push({ line, spark, life: isHeavy ? 0.18 : 0.085, maxLife: isHeavy ? 0.18 : 0.085 });
    }

    update(dt) {
      for (let i = this.items.length - 1; i >= 0; i--) {
        const it = this.items[i];
        it.life -= dt;
        if (it.life <= 0) {
          this.scene.remove(it.line);
          this.scene.remove(it.spark);
          it.line.geometry.dispose();
          it.line.material.dispose();
          it.spark.material.dispose();
          this.items.splice(i, 1);
        } else {
          const a = it.life / it.maxLife;
          it.line.material.opacity = a;
          it.spark.material.opacity = a;
        }
      }
    }
  }

  window.FirefightWeapons = {
    DEFS: WEAPON_DEFS,
    buildWeaponModel,
    TracerSystem,
  };
})();
