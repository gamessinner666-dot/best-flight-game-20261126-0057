// Custom GLSL atmospheric Rayleigh/Mie sky dome, sunlit layered cloud deck, and weather palettes.
import * as THREE from 'three';

const PALETTES = {
  golden: {
    zenith: 0x22609e,
    midSky: 0x6ea8d4,
    horizon: 0xf7cfa0,
    sunColor: 0xffe0aa,
    sunDir: [0.44, 0.34, -0.83],
    sunIntensity: 2.75,
    hemiSky: 0xbde0ff,
    hemiGround: 0x63584b,
    hemiIntensity: 1.38,
    fogColor: 0xd9d7cf,
    fogDensity: 0.00019,
    cloudTop: 0xfffaf0,
    cloudBottom: 0xc2d3e3,
    deepWater: 0x0f5778,
    shallowWater: 0x2ba8b8,
    rain: false,
  },
  dawn: {
    zenith: 0x3b6fa3,
    midSky: 0x99b7d4,
    horizon: 0xfad09e,
    sunColor: 0xffd79e,
    sunDir: [0.58, 0.44, -0.68],
    sunIntensity: 2.95,
    hemiSky: 0xdce7f5,
    hemiGround: 0x875f48,
    hemiIntensity: 1.48,
    fogColor: 0xebd0b5,
    fogDensity: 0.00018,
    cloudTop: 0xfff3e0,
    cloudBottom: 0xc2b8c7,
    deepWater: 0x185575,
    shallowWater: 0x32a0ad,
    rain: false,
  },
  squall: {
    zenith: 0x273545,
    midSky: 0x4c5f70,
    horizon: 0x8697a4,
    sunColor: 0xcfdde8,
    sunDir: [0.22, 0.38, -0.89],
    sunIntensity: 1.25,
    hemiSky: 0x8ea2b3,
    hemiGround: 0x2e363c,
    hemiIntensity: 0.92,
    fogColor: 0x7f919e,
    fogDensity: 0.00044,
    cloudTop: 0xbac5ce,
    cloudBottom: 0x455361,
    deepWater: 0x112533,
    shallowWater: 0x244f59,
    rain: true,
  },
  wildfire: {
    zenith: 0x2e304a,
    midSky: 0x8c5646,
    horizon: 0xe89b56,
    sunColor: 0xffa852,
    sunDir: [-0.32, 0.21, -0.92],
    sunIntensity: 2.15,
    hemiSky: 0xd99b72,
    hemiGround: 0x452d24,
    hemiIntensity: 0.95,
    fogColor: 0xc78f66,
    fogDensity: 0.00033,
    cloudTop: 0xffcda0,
    cloudBottom: 0x6b4b4a,
    deepWater: 0x172a3b,
    shallowWater: 0x3b636b,
    rain: false,
  },
  twilight: {
    zenith: 0x10203a,
    midSky: 0x2a486e,
    horizon: 0x99b8cf,
    sunColor: 0xd9ebff,
    sunDir: [0.52, 0.16, -0.84],
    sunIntensity: 1.65,
    hemiSky: 0x7da4cc,
    hemiGround: 0x29323d,
    hemiIntensity: 0.88,
    fogColor: 0x8ba7be,
    fogDensity: 0.00026,
    cloudTop: 0xe6f0fa,
    cloudBottom: 0x4b627d,
    deepWater: 0x091d30,
    shallowWater: 0x1d5263,
    rain: false,
  },
  night: {
    zenith: 0x060d1c,
    midSky: 0x102340,
    horizon: 0x2a4b6b,
    sunColor: 0xaad2ff,
    sunDir: [0.25, 0.32, -0.91],
    sunIntensity: 0.92,
    hemiSky: 0x466b94,
    hemiGround: 0x141d29,
    hemiIntensity: 0.65,
    fogColor: 0x1e344a,
    fogDensity: 0.00032,
    cloudTop: 0x5c7c9e,
    cloudBottom: 0x1b2b3d,
    deepWater: 0x05101d,
    shallowWater: 0x0e2c3d,
    rain: false,
  },
};

export function createAtmosphericSky(scene) {
  const skyUniforms = {
    uZenith: { value: new THREE.Color(PALETTES.golden.zenith) },
    uMidSky: { value: new THREE.Color(PALETTES.golden.midSky) },
    uHorizon: { value: new THREE.Color(PALETTES.golden.horizon) },
    uSunDir: { value: new THREE.Vector3(...PALETTES.golden.sunDir).normalize() },
    uSunColor: { value: new THREE.Color(PALETTES.golden.sunColor) },
  };

  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4200, 32, 20),
    new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vDir;

        float sHash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float sNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x),
                     mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float sFbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * sNoise(p);
            p *= 2.08;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 d = normalize(vDir);
          float h = clamp(d.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
          col = mix(col, uZenith, smoothstep(0.2, 0.85, h));

          // Mie atmospheric sun glow + soft solar disc (gentle, zero blown-out washout)
          float sunCos = max(dot(d, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunCos, 10.0) * 0.26;
          col += uSunColor * pow(sunCos, 96.0) * 0.42;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.9988, 0.9997, sunCos) * 1.1;

          // Painterly wispy layered cirrus & cumulus cloud bands projected onto sky dome
          if (d.y > 0.02) {
            vec2 cUv = d.xz / (d.y + 0.16);
            float n1 = sFbm(cUv * vec2(0.55, 1.35) + vec2(1.4, -0.7));
            float n2 = sFbm(cUv * vec2(1.3, 2.6) - vec2(0.8, 2.1));
            float cloud = smoothstep(0.47, 0.78, n1 * 0.72 + n2 * 0.28);
            float elevFade = smoothstep(0.02, 0.14, d.y) * (1.0 - smoothstep(0.52, 0.88, d.y));
            float cMask = cloud * elevFade * 0.78;
            vec3 cLit = mix(vec3(0.96, 0.97, 1.0), uSunColor * 1.08, pow(sunCos, 3.0) * 0.55 + 0.15);
            vec3 cShade = mix(uMidSky * 0.92, uHorizon, 0.45);
            vec3 cloudCol = mix(cShade, cLit, smoothstep(0.35, 0.75, n1));
            col = mix(col, cloudCol, cMask);
          }

          // Subtle horizon atmospheric band
          float band = exp(-abs(d.y) * 14.0);
          col = mix(col, uHorizon * 1.06, band * 0.28);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  scene.add(skyMesh);

  // Directional Sun with crisp soft shadows
  const sunLight = new THREE.DirectionalLight(0xffd596, 2.35);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 20;
  sunLight.shadow.camera.far = 1800;
  const sc = 420;
  sunLight.shadow.camera.left = -sc;
  sunLight.shadow.camera.right = sc;
  sunLight.shadow.camera.top = sc;
  sunLight.shadow.camera.bottom = -sc;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0x99c4e6, 0x463d35, 1.05);
  scene.add(hemiLight);

  scene.fog = new THREE.FogExp2(PALETTES.golden.fogColor, PALETTES.golden.fogDensity);

  // Procedural wispy sky dome carries the horizon clouds cleanly (no blobby 3D spheres!)
  const cloudGroup = {
    setColors() {},
    update() {},
  };

  // 3D Rain streaks for storm squalls
  const rainCount = 720;
  const rainPos = new Float32Array(rainCount * 6);
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 120;
    const ry = (Math.random() - 0.5) * 70;
    const rz = (Math.random() - 0.5) * 120;
    rainPos[i * 6] = rx;
    rainPos[i * 6 + 1] = ry;
    rainPos[i * 6 + 2] = rz;
    rainPos[i * 6 + 3] = rx - 0.8;
    rainPos[i * 6 + 4] = ry - 4.2;
    rainPos[i * 6 + 5] = rz - 1.2;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xd0e2f0, transparent: true, opacity: 0.34 })
  );
  rainLines.visible = false;
  scene.add(rainLines);

  let activePalette = PALETTES.golden;

  return {
    applyMissionLighting(weatherKey, oceanUniforms) {
      const p = PALETTES[weatherKey] || PALETTES.golden;
      activePalette = p;

      const sDir = new THREE.Vector3(...p.sunDir).normalize();
      skyUniforms.uZenith.value.setHex(p.zenith);
      skyUniforms.uMidSky.value.setHex(p.midSky);
      skyUniforms.uHorizon.value.setHex(p.horizon);
      skyUniforms.uSunDir.value.copy(sDir);
      skyUniforms.uSunColor.value.setHex(p.sunColor);

      sunLight.color.setHex(p.sunColor);
      sunLight.intensity = p.sunIntensity;
      hemiLight.color.setHex(p.hemiSky);
      hemiLight.groundColor.setHex(p.hemiGround);
      hemiLight.intensity = p.hemiIntensity;

      scene.fog.color.setHex(p.fogColor);
      scene.fog.density = p.fogDensity;

      cloudGroup.setColors(p.cloudTop, p.cloudBottom);
      rainLines.visible = Boolean(p.rain);

      if (oceanUniforms) {
        oceanUniforms.uSunDir.value.copy(sDir);
        oceanUniforms.uSunColor.value.setHex(p.sunColor);
        oceanUniforms.uSkyHorizon.value.setHex(p.horizon);
        oceanUniforms.uSkyZenith.value.setHex(p.zenith);
        oceanUniforms.uDeepColor.value.setHex(p.deepWater);
        oceanUniforms.uShallowColor.value.setHex(p.shallowWater);
        oceanUniforms.uFogColor.value.setHex(p.fogColor);
        oceanUniforms.uFogDensity.value = p.fogDensity;
      }
    },

    updateWeatherEffects(dt, timeSec, focusPos) {
      skyMesh.position.copy(focusPos);
      const sDir = skyUniforms.uSunDir.value;
      sunLight.position.copy(focusPos).addScaledVector(sDir, 680);
      sunLight.target.position.copy(focusPos);

      cloudGroup.update(dt);

      if (rainLines.visible) {
        rainLines.position.set(
          focusPos.x,
          focusPos.y - ((timeSec * 85) % 30),
          focusPos.z
        );
      }
    },

    getPalette() {
      return activePalette;
    },
  };
}

function createCloudBankTexture(variant) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);

  // Layered multi-lobe billowing cumulus puffs with bright tops & soft cool shadowed bases
  const lobes = variant === 0
    ? [
        [135, 165, 92, 54], [225, 140, 118, 76], [322, 152, 102, 64],
        [390, 174, 72, 44], [180, 118, 74, 58], [278, 116, 84, 62],
      ]
    : [
        [115, 170, 82, 46], [205, 148, 112, 68], [295, 134, 114, 74],
        [380, 162, 86, 52], [248, 112, 78, 56],
      ];

  // Soft shadowed base under-layer
  for (const [lx, ly, rx, ry] of lobes) {
    ctx.save();
    ctx.translate(lx, ly + 18);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
    g.addColorStop(0, 'rgba(176, 194, 212, 0.72)');
    g.addColorStop(0.58, 'rgba(164, 184, 204, 0.42)');
    g.addColorStop(1, 'rgba(164, 184, 204, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Luminous sunlit upper billow domes
  for (const [lx, ly, rx, ry] of lobes) {
    ctx.save();
    ctx.translate(lx, ly - 4);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, -rx * 0.25, rx * 0.08, 0, 0, rx);
    g.addColorStop(0, 'rgba(255, 253, 246, 0.96)');
    g.addColorStop(0.52, 'rgba(248, 245, 238, 0.78)');
    g.addColorStop(0.82, 'rgba(225, 230, 238, 0.28)');
    g.addColorStop(1, 'rgba(225, 230, 238, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCloudDeck(scene) {
  const group = new THREE.Group();
  const tex0 = createCloudBankTexture(0);
  const tex1 = createCloudBankTexture(1);
  const mat0 = new THREE.SpriteMaterial({ map: tex0, color: 0xfffaf0, transparent: true, opacity: 0.9, depthWrite: false });
  const mat1 = new THREE.SpriteMaterial({ map: tex1, color: 0xfffaf0, transparent: true, opacity: 0.85, depthWrite: false });

  const clusters = [];
  for (let i = 0; i < 48; i++) {
    const angle = (i / 48) * Math.PI * 2 + (i % 5) * 0.14;
    const dist = 620 + ((i * 233) % 1950);
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist - 280;
    const cy = 290 + ((i * 67) % 270);

    const sprite = new THREE.Sprite(i % 2 === 0 ? mat0 : mat1);
    const w = 260 + ((i * 71) % 240);
    sprite.position.set(cx, cy, cz);
    sprite.scale.set(w, w * 0.44, 1);
    group.add(sprite);
    clusters.push({ node: sprite, speed: 1.5 + (i % 5) * 0.35 });
  }

  scene.add(group);
  return {
    setColors(topHex) {
      mat0.color.setHex(topHex);
      mat1.color.setHex(topHex);
    },
    update(dt) {
      for (const cl of clusters) {
        cl.node.position.x += cl.speed * dt;
        if (cl.node.position.x > 2400) cl.node.position.x = -2400;
      }
    },
  };
}
