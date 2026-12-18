/* Blood Gulch-Inspired Alien Canyon World Builder & Collision Engine */
(function () {
  class FirefightWorld {
    constructor(scene) {
      this.scene = scene;
      this.colliders = []; // { type:'box', minX, maxX, minY, maxY, minZ, maxZ } or { type:'cyl', x, z, r, maxY }
      this.walkables = []; // { minX, maxX, minZ, maxZ, getY(x,z) }
      this.solidMeshes = [];
      this.boundsX = 52;
      this.boundsZ = 104;
      this.buildSkyAndLighting();
      this.buildTerrain();
      this.buildCanyonWalls();
      this.buildBase(0, -76, 1, 0x3ad8ff);   // North UNSC Blue Base (faces +Z)
      this.buildBase(0, 76, -1, 0xff5a36);   // South Outpost Red Base (faces -Z)
      this.buildCoverAndRocks();
    }

    // Deterministic rolling Blood Gulch terrain height
    getTerrainHeight(x, z) {
      // Flatten around North & South bases
      const dNorth = Math.hypot(x, z + 76);
      const dSouth = Math.hypot(x, z - 76);
      const baseFlatten = Math.min(1, Math.max(0, (Math.min(dNorth, dSouth) - 16) / 14));

      // Gentle rolling gulch hills + central ridge
      let h =
        Math.sin(x * 0.065) * Math.cos(z * 0.042) * 2.1 +
        Math.sin(x * 0.13 + 1.2) * Math.sin(z * 0.09) * 0.75 +
        Math.cos(z * 0.025) * 1.1;

      // Slight raised sides along canyon edges
      const edgeX = Math.max(0, Math.abs(x) - 34);
      h += edgeX * edgeX * 0.042;
      const edgeZ = Math.max(0, Math.abs(z) - 88);
      h += edgeZ * edgeZ * 0.035;

      return h * baseFlatten;
    }

    // Includes base floors, ramps, and roof decks
    getSurfaceHeight(x, z, currentY = 0) {
      let bestY = this.getTerrainHeight(x, z);
      for (let i = 0; i < this.walkables.length; i++) {
        const w = this.walkables[i];
        if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ) {
          const wy = w.getY(x, z);
          if (wy <= currentY + 1.65 && wy > bestY) {
            bestY = wy;
          }
        }
      }
      return bestY;
    }

    _makeSandTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#a86442';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4200; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const v = Math.floor(110 + Math.random() * 80);
        ctx.fillStyle = `rgba(${v}, ${Math.floor(v * 0.58)}, ${Math.floor(v * 0.36)}, 0.35)`;
        ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(28, 52);
      return tex;
    }

    _makeMetalTexture(accentHex) {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#384350';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#252d36';
      ctx.lineWidth = 4;
      for (let y = 0; y < 256; y += 64) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
      }
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
      }
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 120, 256, 8);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    buildSkyAndLighting() {
      this.scene.fog = new THREE.FogExp2(0x3a2626, 0.0036);

      // Procedural Alien Sky Dome
      const skyCanvas = document.createElement('canvas');
      skyCanvas.width = 1024; skyCanvas.height = 512;
      const ctx = skyCanvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.0, '#070b1e');
      grad.addColorStop(0.35, '#192347');
      grad.addColorStop(0.62, '#6e3d3a');
      grad.addColorStop(0.82, '#c87246');
      grad.addColorStop(1.0, '#5a3126');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      // Crisp alien stars
      for (let i = 0; i < 650; i++) {
        const sx = Math.random() * 1024;
        const sy = Math.random() * 240;
        const a = 0.35 + Math.random() * 0.65;
        ctx.fillStyle = `rgba(220, 240, 255, ${a})`;
        ctx.fillRect(sx, sy, Math.random() > 0.85 ? 2 : 1, Math.random() > 0.85 ? 2 : 1);
      }

      const skyTex = new THREE.CanvasTexture(skyCanvas);
      const skyMesh = new THREE.Mesh(
        new THREE.SphereGeometry(360, 32, 20),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      this.scene.add(skyMesh);

      // Giant Ringed Gas Giant in the Alien Sky
      const planetGroup = new THREE.Group();
      planetGroup.position.set(140, 135, -210);
      const planet = new THREE.Mesh(
        new THREE.SphereGeometry(36, 28, 24),
        new THREE.MeshStandardMaterial({ color: 0xd49a6a, roughness: 0.85, metalness: 0.05, fog: false, emissive: 0x3a1f14, emissiveIntensity: 0.45 })
      );
      planetGroup.add(planet);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(46, 74, 48),
        new THREE.MeshBasicMaterial({ color: 0xe6c39c, side: THREE.DoubleSide, transparent: true, opacity: 0.55, fog: false })
      );
      ring.rotation.x = Math.PI * 0.38;
      ring.rotation.y = 0.35;
      planetGroup.add(ring);
      this.scene.add(planetGroup);

      // Twin Moons
      const moon1 = new THREE.Mesh(
        new THREE.SphereGeometry(11, 20, 16),
        new THREE.MeshBasicMaterial({ color: 0xc8e4ff, fog: false })
      );
      moon1.position.set(-150, 125, -170);
      this.scene.add(moon1);

      const moon2 = new THREE.Mesh(
        new THREE.SphereGeometry(6.5, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xffc69e, fog: false })
      );
      moon2.position.set(-112, 102, -195);
      this.scene.add(moon2);

      // Lights
      const hemi = new THREE.HemisphereLight(0x8bb6ff, 0x7d452a, 0.72);
      this.scene.add(hemi);

      const sun = new THREE.DirectionalLight(0xffe1bd, 1.35);
      sun.position.set(85, 110, 45);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 20;
      sun.shadow.camera.far = 320;
      const d = 115;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);
    }

    buildTerrain() {
      const width = 140;
      const length = 240;
      const geo = new THREE.PlaneGeometry(width, length, 84, 130);
      geo.rotateX(-Math.PI / 2);

      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const c = new THREE.Color();

      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const y = this.getTerrainHeight(x, z);
        pos.setY(i, y);

        // Blend dusty red-ochre, pale sandstone, and muted alien sage grass in the gulch floor
        const grassiness = Math.max(0, 1 - Math.abs(x) / 36) * (0.5 + 0.5 * Math.sin(x * 0.11) * Math.cos(z * 0.08));
        if (y > 4.5) {
          c.setRGB(0.58, 0.31, 0.21);
        } else if (grassiness > 0.52) {
          c.setRGB(0.45, 0.44, 0.26);
        } else {
          c.setRGB(0.68, 0.40, 0.26);
        }
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();

      const mat = new THREE.MeshStandardMaterial({
        map: this._makeSandTexture(),
        vertexColors: true,
        roughness: 0.92,
        metalness: 0.04,
      });
      const terrain = new THREE.Mesh(geo, mat);
      terrain.receiveShadow = true;
      this.scene.add(terrain);
      this.solidMeshes.push(terrain);
    }

    buildCanyonWalls() {
      const cliffMat = new THREE.MeshStandardMaterial({ color: 0x7b3e26, roughness: 0.94, metalness: 0.02 });
      const strataMat = new THREE.MeshStandardMaterial({ color: 0x985334, roughness: 0.9, metalness: 0.04 });

      // East & West towering canyon cliffs
      for (let side of [-1, 1]) {
        for (let z = -112; z <= 112; z += 18) {
          const h = 28 + Math.sin(z * 0.07 + side) * 9;
          const w = 18 + Math.cos(z * 0.11) * 4;
          const x = side * (60 + Math.sin(z * 0.05) * 3);
          const cliff = new THREE.Mesh(new THREE.BoxGeometry(w, h, 21), (Math.abs(z) % 36 === 0) ? strataMat : cliffMat);
          cliff.position.set(x, h * 0.5 - 2, z);
          cliff.castShadow = true;
          cliff.receiveShadow = true;
          this.scene.add(cliff);
          this.solidMeshes.push(cliff);
        }
      }

      // North & South canyon end walls
      for (let end of [-1, 1]) {
        for (let x = -56; x <= 56; x += 18) {
          const h = 30 + Math.cos(x * 0.09) * 8;
          const wall = new THREE.Mesh(new THREE.BoxGeometry(21, h, 18), cliffMat);
          wall.position.set(x, h * 0.5 - 2, end * 116);
          wall.receiveShadow = true;
          this.scene.add(wall);
          this.solidMeshes.push(wall);
        }
      }
    }

    _addBoxCollider(x, y, z, w, h, d, mesh) {
      this.colliders.push({
        type: 'box',
        minX: x - w / 2, maxX: x + w / 2,
        minY: y - h / 2, maxY: y + h / 2,
        minZ: z - d / 2, maxZ: z + d / 2,
      });
      if (mesh) this.solidMeshes.push(mesh);
    }

    buildBase(cx, cz, facingZ, accentColor) {
      const hexStr = '#' + accentColor.toString(16).padStart(6, '0');
      const wallMat = new THREE.MeshStandardMaterial({
        map: this._makeMetalTexture(hexStr),
        roughness: 0.55,
        metalness: 0.45,
      });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x26303c, roughness: 0.6, metalness: 0.5 });
      const glowMat = new THREE.MeshBasicMaterial({ color: accentColor });

      const baseY = 0;
      const roofY = 4.6;

      // Main foundation deck
      const floor = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 14), darkMat);
      floor.position.set(cx, baseY + 0.2, cz);
      floor.receiveShadow = true;
      this.scene.add(floor);
      this.walkables.push({ minX: cx - 9, maxX: cx + 9, minZ: cz - 7, maxZ: cz + 7, getY: () => baseY + 0.45 });

      // Roof deck
      const roof = new THREE.Mesh(new THREE.BoxGeometry(18, 0.5, 14), darkMat);
      roof.position.set(cx, roofY, cz);
      roof.castShadow = true;
      roof.receiveShadow = true;
      this.scene.add(roof);
      this.solidMeshes.push(roof);
      this.walkables.push({ minX: cx - 9, maxX: cx + 9, minZ: cz - 7, maxZ: cz + 7, getY: () => roofY + 0.25 });

      // Side walls (solid left & right bunker pillars)
      for (let side of [-1, 1]) {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.4, 14), wallMat);
        sw.position.set(cx + side * 8.3, baseY + 2.4, cz);
        sw.castShadow = true; sw.receiveShadow = true;
        this.scene.add(sw);
        this._addBoxCollider(cx + side * 8.3, baseY + 2.4, cz, 1.4, 4.4, 14, sw);

        // Front flanking bunker walls leaving wide center entrance
        const fw = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.4, 1.4), wallMat);
        fw.position.set(cx + side * 5.8, baseY + 2.4, cz + facingZ * 6.3);
        fw.castShadow = true; fw.receiveShadow = true;
        this.scene.add(fw);
        this._addBoxCollider(cx + side * 5.8, baseY + 2.4, cz + facingZ * 6.3, 5.6, 4.4, 1.4, fw);

        // Roof battlements
        const para = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.15, 0.7), darkMat);
        para.position.set(cx + side * 5.6, roofY + 0.8, cz + facingZ * 6.65);
        para.castShadow = true;
        this.scene.add(para);
        this._addBoxCollider(cx + side * 5.6, roofY + 0.8, cz + facingZ * 6.65, 5.5, 1.15, 0.7, para);
      }

      // Back wall
      const bw = new THREE.Mesh(new THREE.BoxGeometry(18, 4.4, 1.4), wallMat);
      bw.position.set(cx, baseY + 2.4, cz - facingZ * 6.3);
      bw.castShadow = true; bw.receiveShadow = true;
      this.scene.add(bw);
      this._addBoxCollider(cx, baseY + 2.4, cz - facingZ * 6.3, 18, 4.4, 1.4, bw);

      // Glowing UNSC beacon strips & antenna
      const strip = new THREE.Mesh(new THREE.BoxGeometry(12, 0.25, 0.3), glowMat);
      strip.position.set(cx, roofY + 0.3, cz + facingZ * 7.05);
      this.scene.add(strip);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 7, 8), darkMat);
      mast.position.set(cx, roofY + 3.5, cz - facingZ * 5.2);
      this.scene.add(mast);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), glowMat);
      beacon.position.set(cx, roofY + 7.2, cz - facingZ * 5.2);
      this.scene.add(beacon);

      // Walkable Side Ramp leading to roof deck
      const rampX = cx + 11.1;
      const rampLen = 13;
      const rampZStart = cz + facingZ * 7; // ground end
      const rampZEnd = cz - facingZ * 6;   // roof end
      const rampSlope = Math.atan2(roofY + 0.25, rampLen);
      const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, Math.hypot(rampLen, roofY + 0.25)), darkMat);
      rampMesh.position.set(rampX, (roofY + 0.25) * 0.5, (rampZStart + rampZEnd) * 0.5);
      rampMesh.rotation.x = facingZ * rampSlope;
      rampMesh.castShadow = true; rampMesh.receiveShadow = true;
      this.scene.add(rampMesh);
      this.solidMeshes.push(rampMesh);

      const minRZ = Math.min(rampZStart, rampZEnd);
      const maxRZ = Math.max(rampZStart, rampZEnd);
      this.walkables.push({
        minX: rampX - 2.3, maxX: rampX + 2.3,
        minZ: minRZ, maxZ: maxRZ,
        getY: (_x, z) => {
          const t = facingZ > 0 ? (rampZStart - z) / rampLen : (z - rampZStart) / rampLen;
          return Math.max(0, Math.min(1, t)) * (roofY + 0.25);
        }
      });
    }

    buildCoverAndRocks() {
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x8b4c30, roughness: 0.92, metalness: 0.04 });
      const crateMat = new THREE.MeshStandardMaterial({ color: 0x3b4e5a, roughness: 0.55, metalness: 0.45 });
      const stripMat = new THREE.MeshBasicMaterial({ color: 0x4be3ff });

      // Iconic Blood Gulch central rock formations & boulders
      const rocks = [
        { x: 0, z: 0, r: 4.8, h: 5.5 },
        { x: -16, z: -22, r: 3.6, h: 4.4 },
        { x: 18, z: 20, r: 3.9, h: 4.8 },
        { x: -22, z: 28, r: 3.4, h: 3.8 },
        { x: 24, z: -30, r: 3.5, h: 4.2 },
        { x: -10, z: 46, r: 2.8, h: 3.2 },
        { x: 12, z: -46, r: 2.9, h: 3.5 },
        { x: -30, z: -4, r: 4.2, h: 5.2 },
        { x: 30, z: 4, r: 4.0, h: 5.0 },
      ];

      for (const rk of rocks) {
        const y = this.getTerrainHeight(rk.x, rk.z);
        const geo = new THREE.DodecahedronGeometry(rk.r, 1);
        geo.scale(1.15, rk.h / rk.r, 0.95);
        const mesh = new THREE.Mesh(geo, rockMat);
        mesh.position.set(rk.x, y + rk.h * 0.42, rk.z);
        mesh.rotation.y = rk.x * 0.37;
        mesh.castShadow = true; mesh.receiveShadow = true;
        this.scene.add(mesh);
        this.solidMeshes.push(mesh);
        this.colliders.push({ type: 'cyl', x: rk.x, z: rk.z, r: rk.r * 0.92, maxY: y + rk.h });
      }

      // Tactical UNSC Supply Crates & Low Cover Barricades
      const crates = [
        { x: -7, z: -52, w: 3.4, h: 1.5, d: 1.6 },
        { x: 7, z: -52, w: 3.4, h: 1.5, d: 1.6 },
        { x: -7, z: 52, w: 3.4, h: 1.5, d: 1.6 },
        { x: 7, z: 52, w: 3.4, h: 1.5, d: 1.6 },
        { x: -11, z: 2, w: 2.4, h: 2.2, d: 2.4 },
        { x: 11, z: -4, w: 2.4, h: 2.2, d: 2.4 },
        { x: 0, z: -26, w: 4.2, h: 1.35, d: 1.2 },
        { x: 0, z: 26, w: 4.2, h: 1.35, d: 1.2 },
      ];
      for (const cr of crates) {
        const y = this.getTerrainHeight(cr.x, cr.z);
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(cr.w, cr.h, cr.d), crateMat);
        mesh.position.set(cr.x, y + cr.h * 0.5, cr.z);
        mesh.castShadow = true; mesh.receiveShadow = true;
        this.scene.add(mesh);
        const trim = new THREE.Mesh(new THREE.BoxGeometry(cr.w + 0.04, 0.1, cr.d + 0.04), stripMat);
        trim.position.set(cr.x, y + cr.h * 0.8, cr.z);
        this.scene.add(trim);
        this._addBoxCollider(cr.x, y + cr.h * 0.5, cr.z, cr.w, cr.h, cr.d, mesh);
      }
    }

    resolveHorizontalCollision(pos, radius, feetY) {
      // Canyon outer bounds
      pos.x = Math.max(-this.boundsX, Math.min(this.boundsX, pos.x));
      pos.z = Math.max(-this.boundsZ, Math.min(this.boundsZ, pos.z));

      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        if (c.type === 'cyl') {
          if (feetY > c.maxY - 0.3) continue;
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const dist = Math.hypot(dx, dz);
          const minDist = c.r + radius;
          if (dist < minDist && dist > 0.0001) {
            const push = (minDist - dist) / dist;
            pos.x += dx * push;
            pos.z += dz * push;
          }
        } else if (c.type === 'box') {
          if (feetY >= c.maxY - 0.25 || feetY + 1.75 <= c.minY) continue;
          const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
          const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
          const dx = pos.x - cx;
          const dz = pos.z - cz;
          const distSq = dx * dx + dz * dz;
          if (distSq < radius * radius) {
            if (distSq > 0.00001) {
              const dist = Math.sqrt(distSq);
              const push = (radius - dist) / dist;
              pos.x += dx * push;
              pos.z += dz * push;
            } else {
              // Inside box center fallback
              const dLeft = Math.abs(pos.x - c.minX);
              const dRight = Math.abs(c.maxX - pos.x);
              const dFront = Math.abs(pos.z - c.minZ);
              const dBack = Math.abs(c.maxZ - pos.z);
              const m = Math.min(dLeft, dRight, dFront, dBack);
              if (m === dLeft) pos.x = c.minX - radius;
              else if (m === dRight) pos.x = c.maxX + radius;
              else if (m === dFront) pos.z = c.minZ - radius;
              else pos.z = c.maxZ + radius;
            }
          }
        }
      }
    }
  }

  window.FirefightWorld = FirefightWorld;
})();
