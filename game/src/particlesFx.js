// Soft billboard smoke sprites, sleek wingtip vortex contrail ribbons, touchdown puffs, and parachute supply crates.
import * as THREE from 'three';
import { sampleTerrainHeight } from './terrainWorld.js';

function createSoftSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  g.addColorStop(0.4, 'rgba(255, 255, 255, 0.48)');
  g.addColorStop(0.75, 'rgba(255, 255, 255, 0.12)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createParticleFx(scene) {
  const group = new THREE.Group();
  scene.add(group);

  const smokeTex = createSoftSmokeTexture();
  const particles = [];
  const crates = [];
  const ribbons = [];

  function spawnSprite(pos, vel, color, sizeStart, sizeEnd, life, opacity = 0.55) {
    if (particles.length > 240) {
      const oldest = particles.shift();
      group.remove(oldest.sprite);
    }
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.set(sizeStart, sizeStart, 1);
    group.add(sprite);
    particles.push({
      sprite,
      vel: vel.clone(),
      sizeStart,
      sizeEnd,
      opacity,
      age: 0,
      life,
    });
  }

  return {
    emitWingtipVortex(worldPos, vel) {
      spawnSprite(worldPos, vel.clone().multiplyScalar(0.03), 0xf4f9ff, 0.55, 2.1, 0.65, 0.3);
    },

    // Delicate tapered wispy wingtip condensation thread (crossed ultra-thin fading ribbon — never a stiff pipe!)
    addVortexRibbon(points, color = 0xf4f9ff, opacity = 0.34) {
      const curve = new THREE.CatmullRomCurve3(points);
      const samples = curve.getPoints(28);
      const verts = [];
      const alphas = [];
      const halfW = 0.048;
      for (let i = 0; i < samples.length - 1; i++) {
        const t0 = i / (samples.length - 1);
        const t1 = (i + 1) / (samples.length - 1);
        const p0 = samples[i];
        const p1 = samples[i + 1];
        const w0 = halfW * (1 + t0 * 1.9);
        const w1 = halfW * (1 + t1 * 1.9);
        const a0 = Math.pow(1 - t0, 1.85) * opacity;
        const a1 = Math.pow(1 - t1, 1.85) * opacity;
        // Horizontal ribbon
        verts.push(
          p0.x - w0, p0.y, p0.z,
          p0.x + w0, p0.y, p0.z,
          p1.x + w1, p1.y, p1.z,
          p0.x - w0, p0.y, p0.z,
          p1.x + w1, p1.y, p1.z,
          p1.x - w1, p1.y, p1.z
        );
        alphas.push(a0, a0, a1, a0, a1, a1);
        // Vertical crossed ribbon so it looks delicate from any banking angle
        verts.push(
          p0.x, p0.y - w0, p0.z,
          p0.x, p0.y + w0, p0.z,
          p1.x, p1.y + w1, p1.z,
          p0.x, p0.y - w0, p0.z,
          p1.x, p1.y + w1, p1.z,
          p1.x, p1.y - w1, p1.z
        );
        alphas.push(a0 * 0.7, a0 * 0.7, a1 * 0.7, a0 * 0.7, a1 * 0.7, a1 * 0.7);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('aAlpha', new THREE.Float32BufferAttribute(alphas, 1));
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(color) } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        vertexShader: `
          attribute float aAlpha;
          varying float vAlpha;
          void main() {
            vAlpha = aAlpha;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          varying float vAlpha;
          void main() {
            gl_FragColor = vec4(uColor, vAlpha);
          }
        `,
      });
      const mesh = new THREE.Mesh(geo, mat);
      group.add(mesh);
      ribbons.push(mesh);
    },

    emitTouchdownPuff(worldPos) {
      for (let i = 0; i < 10; i++) {
        const p = worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4.2, -1.2, (Math.random() - 0.5) * 3.2));
        const v = new THREE.Vector3((Math.random() - 0.5) * 2.6, 1.2 + Math.random() * 1.8, (Math.random() - 0.5) * 2.6);
        spawnSprite(p, v, 0xeaeff2, 2.4, 7.2, 2.0, 0.46);
      }
    },

    emitEngineSmokeAndFire(worldPos, isFire) {
      const p = worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.0, (Math.random() - 0.5) * 0.7, 0));
      const v = new THREE.Vector3((Math.random() - 0.5) * 2.0, 1.8 + Math.random() * 2.0, (Math.random() - 0.5) * 2.0);
      spawnSprite(p, v, isFire ? 0xff7b29 : 0x525860, 1.8, 6.2, isFire ? 0.9 : 1.7, isFire ? 0.68 : 0.38);
    },

    emitSignalFlareSmoke(padPos, liftIdx = 0) {
      // Tall, vivid glowing amber-orange canyon signal flare smoke billowing on the wind
      const driftX = Math.pow(liftIdx, 1.2) * 1.35;
      const driftZ = -liftIdx * 0.55;
      const p = padPos.clone().add(new THREE.Vector3(6 + driftX, 2.2 + liftIdx * 3.9, 6 + driftZ));
      const v = new THREE.Vector3(2.8 + Math.random() * 1.4, 7.6 + Math.random() * 2.2, -1.2);
      const col = liftIdx < 5 ? 0xff8a24 : liftIdx < 12 ? 0xffbf5e : 0xffe4b0;
      spawnSprite(p, v, col, 5.2 + liftIdx * 1.25, 18.0, 3.8, Math.max(0.28, 0.82 - liftIdx * 0.022));
    },

    emitWildfirePlume(firePos) {
      const p = firePos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 18, 2, (Math.random() - 0.5) * 18));
      const isFlame = Math.random() < 0.45;
      const v = new THREE.Vector3(2.2, isFlame ? 9 : 14, -1.5);
      spawnSprite(p, v, isFlame ? 0xff6224 : 0x453d39, isFlame ? 4.2 : 6.0, isFlame ? 7.5 : 18.0, isFlame ? 0.9 : 3.4, isFlame ? 0.78 : 0.42);
    },

    emitWaterSpray(worldPos, count = 4) {
      for (let i = 0; i < count; i++) {
        const p = worldPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, -1.2, (Math.random() - 0.5) * 4));
        const v = new THREE.Vector3((Math.random() - 0.5) * 6, -4 - Math.random() * 4, (Math.random() - 0.5) * 6);
        spawnSprite(p, v, 0xd8f1ff, 2.5, 8.0, 1.2, 0.55);
      }
    },

    spawnParachuteCrate(dropPos, initVel) {
      const cGroup = new THREE.Group();
      cGroup.position.copy(dropPos).add(new THREE.Vector3(0, -2.5, 0));

      const canopy = new THREE.Group();
      const redMat = new THREE.MeshStandardMaterial({ color: 0xd9422b, side: THREE.DoubleSide, roughness: 0.68 });
      const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf7f1e3, side: THREE.DoubleSide, roughness: 0.68 });
      const panels = 8;
      for (let i = 0; i < panels; i++) {
        const seg = new THREE.Mesh(
          new THREE.SphereGeometry(6.2, 10, 8, (i / panels) * Math.PI * 2, Math.PI * 2 / panels, 0, Math.PI * 0.54),
          i % 2 === 0 ? redMat : ivoryMat
        );
        canopy.add(seg);
      }
      canopy.position.y = 9.0;
      cGroup.add(canopy);

      const cordMat = new THREE.LineBasicMaterial({ color: 0xede6d8 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const pts = [
          new THREE.Vector3(0, 1.3, 0),
          new THREE.Vector3(Math.cos(ang) * 5.8, 9.0, Math.sin(ang) * 5.8),
        ];
        cGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), cordMat));
      }

      const crateMesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.0, 2.5, 3.0),
        new THREE.MeshStandardMaterial({ color: 0x9c6432, roughness: 0.82 })
      );
      cGroup.add(crateMesh);

      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(3.14, 0.42, 3.14),
        new THREE.MeshStandardMaterial({ color: 0xf2c257, roughness: 0.38, metalness: 0.42 })
      );
      cGroup.add(strap);

      group.add(cGroup);
      crates.push({
        group: cGroup,
        vel: initVel.clone().multiplyScalar(0.28),
        age: 0,
      });
      return cGroup;
    },

    update(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          group.remove(p.sprite);
          particles.splice(i, 1);
          continue;
        }
        const t = p.age / p.life;
        p.sprite.position.addScaledVector(p.vel, dt);
        const s = p.sizeStart + (p.sizeEnd - p.sizeStart) * t;
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = p.opacity * (1 - t);
      }

      for (const c of crates) {
        c.age += dt;
        const gh = Math.max(0.5, sampleTerrainHeight(c.group.position.x, c.group.position.z));
        if (c.group.position.y > gh + 1.5) {
          c.vel.x *= Math.max(0, 1 - dt * 1.8);
          c.vel.z *= Math.max(0, 1 - dt * 1.8);
          c.vel.y = Math.max(-7.5, c.vel.y - 9.8 * dt * 0.4);
          c.group.position.addScaledVector(c.vel, dt);
          c.group.rotation.z = Math.sin(c.age * 2.4) * 0.08;
        } else {
          c.group.position.y = gh + 1.3;
          c.group.rotation.z *= Math.max(0, 1 - dt * 4);
        }
      }
    },

    clear() {
      for (const p of particles) group.remove(p.sprite);
      for (const c of crates) group.remove(c.group);
      for (const r of ribbons) group.remove(r);
      particles.length = 0;
      crates.length = 0;
      ribbons.length = 0;
    },
  };
}
