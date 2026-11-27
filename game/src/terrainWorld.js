// Procedural Nordic fjord archipelago, custom GLSL Fresnel ocean, airfields, PAPI lights, and landmarks.
import * as THREE from 'three';

export const RUNWAYS = [
  {
    id: 'valvik',
    name: 'VALVIK STRIP',
    rwyCode: 'RWY 36',
    x: 0,
    z: 0,
    y: 14.0,
    length: 520,
    width: 36,
    headingDeg: 0, // South (+Z) -> North (-Z)
    thresholdZ: 235,
    endZ: -235,
    hasTower: true,
    hasPapi: true,
  },
  {
    id: 'skerry',
    name: 'SKERRY OUTPOST',
    rwyCode: 'RWY 36',
    x: 820,
    z: -1120,
    y: 16.0,
    length: 360,
    width: 30,
    headingDeg: 0,
    thresholdZ: -960,
    endZ: -1280,
    hasTower: false,
    hasPapi: true,
  },
  {
    id: 'ridge',
    name: 'RIDGE TIMBER STRIP',
    rwyCode: 'RWY 36',
    x: 960,
    z: 340,
    y: 78.0,
    length: 380,
    width: 30,
    headingDeg: 0,
    thresholdZ: 510,
    endZ: 170,
    hasTower: false,
    hasPapi: true,
  },
];

export const LANDMARKS = {
  lighthouse: { x: -188, z: -365 },
  bridgeZ: -740,
  canyonCenter: { x: -940, z: -260 },
};

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm(x, z, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise(x * freq, z * freq);
    freq *= 2.04;
    amp *= 0.5;
  }
  return sum;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function gauss2(x, z, cx, cz, rx, rz, h) {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return h * Math.exp(-(dx * dx + dz * dz));
}

// Deterministic terrain height sampler (meters above sea level; < 0 is underwater).
export function sampleTerrainHeight(x, z) {
  let h = -22;

  // 1. Main Valvik Harbor Island (horseshoe island around RWY 36)
  h += gauss2(x, z, 20, 10, 420, 470, 39);
  h += gauss2(x, z, 225, -40, 210, 310, 22);
  h += gauss2(x, z, -188, -365, 115, 115, 42); // Lighthouse rocky headland

  // 2. Dramatic Sharp Sculpted Faceted Alpine Peaks flanking the northern fjord vista
  const hornPeak = (cx, cz, rx, rz, hPeak) => {
    const d = Math.hypot((x - cx) / rx, (z - cz) / rz);
    if (d > 2.3) return 0;
    const ridgeAng = Math.atan2(z - cz, x - cx);
    const facet = 1 + 0.17 * Math.cos(ridgeAng * 3.0 + cx * 0.01) + 0.07 * Math.sin(ridgeAng * 5.0 - cz * 0.008);
    return hPeak * Math.exp(-Math.pow(d * facet, 1.32));
  };
  h += hornPeak(-500, -1040, 345, 330, 445); // West Glacier Horn (sharp faceted alpine peak)
  h += hornPeak(410, -1120, 315, 305, 385);  // East Fjord Spire
  h += hornPeak(-110, -1620, 540, 360, 455); // Far Alpine Wall
  h += hornPeak(1100, -520, 340, 400, 290);  // East Timber Peak
  h += hornPeak(-820, -1420, 360, 310, 360); // Northwest Glacier Tooth

  // 3. Bridge Headlands flanking z = -740 strait
  h += gauss2(x, z, -360, -740, 190, 180, 136);
  h += gauss2(x, z, 360, -740, 200, 190, 146);

  // 4. Skerry Outpost Island (NE) & Ridge Timber Plateau (E)
  h += gauss2(x, z, 820, -1120, 250, 330, 40);
  h += gauss2(x, z, 960, 340, 310, 390, 106);

  // 5. Western Red-Granite & Glacier Canyon Massif (x around -940, z from +520 to -1450)
  const canyonWallW = gauss2(x, z, -1260, -340, 290, 1060, 335);
  const canyonWallE = gauss2(x, z, -640, -320, 250, 1000, 280);
  const canyonShelf = gauss2(x, z, -940, -340, 460, 1100, 56);
  h += canyonWallW + canyonWallE + canyonShelf;

  // Flatten the 3 canyon survey camp benches FIRST so the winding river carves cleanly past them without ever damming!
  for (const [cx, cz] of [[-928, 120], [-958, -260], [-905, -690]]) {
    const cd = Math.hypot(x - cx, z - cz);
    if (cd < 44) {
      const f = 1 - smoothstep(18, 44, cd);
      h = h * (1 - f) + 19.8 * f;
    }
  }

  // Carve winding turquoise river gorge down the canyon center (ALWAYS deeper than camp benches so river never cuts off!)
  const riverCenterX = -940 + Math.sin(z * 0.0042) * 75;
  const distRiver = Math.abs(x - riverCenterX);
  const inCanyonZ = smoothstep(660, 420, z) * smoothstep(-1520, -1180, z);
  if (inCanyonZ > 0.001) {
    const carve = (1 - smoothstep(44, 225, distRiver)) * inCanyonZ;
    const riverBed = 17.5 + (1 - smoothstep(0, 34, distRiver)) * -11.5;
    h = h * (1 - carve * 0.94) + riverBed * (carve * 0.94);
    if (distRiver < 24) {
      const ch = (1 - smoothstep(14, 24, distRiver)) * inCanyonZ;
      h = h * (1 - ch) + 11.2 * ch;
    }
  }

  // Natural alpine ridge crags + geological canyon wall striations
  const macro = fbm(x * 0.0018 + 11.4, z * 0.0018 - 7.2, 4);
  const ridged = 1 - Math.abs(fbm(x * 0.0052 - 3.1, z * 0.0052 + 5.7, 4) * 2 - 1);
  const microCrag = fbm(x * 0.018 + 4.3, z * 0.018 - 2.9, 3) - 0.5;
  if (h > -4) {
    const landMask = smoothstep(-4, 24, h);
    h += (macro - 0.45) * 52 * landMask;
    h += ridged * ridged * 74 * smoothstep(42, 195, h);
    h += microCrag * 18 * smoothstep(22, 140, h);
    // Stepped sandstone/granite cliff ledges inside western canyon
    const canyonMask = smoothstep(-540, -720, x) * smoothstep(32, 95, h);
    if (canyonMask > 0.01) {
      h += Math.sin(h * 0.16) * 5.2 * canyonMask;
    }
  }

  // Carve clear harbor channel right under the red suspension bridge (z = -740) and south of RWY 36
  const southBay = gauss2(x, z, 0, 590, 260, 240, 1);
  h -= southBay * 38;
  const northStrait = gauss2(x, z, 0, -720, 215, 360, 1);
  h = h * (1 - northStrait * 0.92) - northStrait * 22;

  // Flatten runways and aprons cleanly
  for (const rwy of RUNWAYS) {
    const dx = Math.abs(x - rwy.x);
    const dz = Math.abs(z - rwy.z);
    const halfW = rwy.width * 0.5 + 48;
    const halfL = rwy.length * 0.5 + 54;
    if (dx < halfW + 75 && dz < halfL + 75) {
      const fx = 1 - smoothstep(halfW - 8, halfW + 72, dx);
      const fz = 1 - smoothstep(halfL - 8, halfL + 72, dz);
      const blend = fx * fz;
      h = h * (1 - blend) + rwy.y * blend;
    }
  }

  return h;
}

export function getNearestRunway(x, z) {
  let best = RUNWAYS[0];
  let bestDist = Infinity;
  for (const rwy of RUNWAYS) {
    const d = Math.hypot(x - rwy.x, z - rwy.z);
    if (d < bestDist) {
      bestDist = d;
      best = rwy;
    }
  }
  return { runway: best, distance: bestDist };
}

export function buildFjordArchipelago(scene) {
  const size = 4600;
  const segs = 280;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, sampleTerrainHeight(x, z));
  }
  geo.computeVertexNormals();

  const norms = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norms.getY(i);
    const slope = 1 - Math.max(0, ny);
    const inCanyon = smoothstep(-520, -760, x);
    const grain = (fbm(x * 0.015, z * 0.015, 2) - 0.5) * 0.08;

    if (y < 2.2) {
      // Wet coastal granite / sand pebble shore
      cTmp.setRGB(0.62 + grain, 0.57 + grain, 0.48 + grain);
    } else if (y > 265 - slope * 50 && slope < 0.46) {
      // Crisp glacial snow cap restricted to high summits (exposes dramatic granite cliffs below!)
      cTmp.setRGB(0.95 + grain * 0.25, 0.97 + grain * 0.2, 1.0);
    } else if (slope > 0.22 || y > 135) {
      // Steep dark alpine granite / sunlit terracotta-ochre canyon cliffs
      if (inCanyon > 0.2) {
        cTmp.setRGB(
          0.74 + grain,
          0.42 + grain * 0.65,
          0.26 + grain * 0.45
        );
      } else {
        cTmp.setRGB(0.38 + grain * 1.1, 0.40 + grain * 1.1, 0.44 + grain * 1.1);
      }
    } else if (y > 88) {
      // Alpine tundra moss & heather
      cTmp.setRGB(0.34 + grain, 0.42 + grain, 0.27 + grain);
    } else {
      // Rich Nordic spruce-meadow green (warm ochre sandstone floor in canyon)
      const r = 0.22 + inCanyon * 0.38 + grain;
      const g = 0.43 - inCanyon * 0.04 + grain;
      const b = 0.22 - inCanyon * 0.03 + grain * 0.5;
      cTmp.setRGB(r, g, b);
    }

    colors[i * 3] = Math.max(0, Math.min(1, cTmp.r));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, cTmp.g));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, cTmp.b));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.03,
  });

  // World-space procedural 3D FBM fragment normal perturbation + alpine rock/snow/meadow shading (zero plastic hills, zero zebra bands!)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vTerrainWorldPos;
         varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vTerrainWorldPos;
         varying vec3 vTerrainWorldNorm;
         float tHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
         }
         float tNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x),
                      mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y);
         }
         float tFbm(vec2 p) {
           float v = 0.0;
           float a = 0.5;
           mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
           for (int i = 0; i < 4; i++) {
             v += a * tNoise(p);
             p = m * p * 2.07;
             a *= 0.5;
           }
           return v;
         }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float slopeAmt = 1.0 - clamp(vTerrainWorldNorm.y, 0.0, 1.0);
         float fbmFlat = tFbm(vTerrainWorldPos.xz * 0.032);
         float fbmFine = tFbm(vTerrainWorldPos.xz * 0.14);
         // Triplanar-style irregular fractured cliff rock (no periodic sine stripes!)
         vec2 cliffUv = vec2((vTerrainWorldPos.x + vTerrainWorldPos.z) * 0.022, vTerrainWorldPos.y * 0.075);
         float rockCrag = tFbm(cliffUv + vec2(fbmFlat * 1.4, 0.0));
         float rockSharp = 1.0 - abs(tNoise(cliffUv * 2.6) * 2.0 - 1.0);
         float strata = 0.88 + 0.24 * tNoise(vec2(vTerrainWorldPos.y * 0.095, fbmFlat * 2.2));
         float cliffShade = mix(0.54, 1.32, rockCrag * 0.62 + rockSharp * 0.38) * strata;
         float meadowShade = mix(0.76, 1.18, fbmFlat * 0.65 + fbmFine * 0.35);
         diffuseColor.rgb *= mix(meadowShade, cliffShade, smoothstep(0.14, 0.42, slopeAmt));
         // Natural weathered rock crevices & crisp high-altitude summit snowcaps (exposes dramatic granite ridges!)
         float snowLine = vTerrainWorldPos.y + (fbmFlat - 0.5) * 62.0 - slopeAmt * 84.0;
         float snowMask = smoothstep(235.0, 285.0, snowLine);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.97, 1.0), snowMask * 0.9);`
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         {
           float sAmt = 1.0 - clamp(vTerrainWorldNorm.y, 0.0, 1.0);
           vec2 pBase = mix(vTerrainWorldPos.xz * 0.09, vec2((vTerrainWorldPos.x + vTerrainWorldPos.z) * 0.048, vTerrainWorldPos.y * 0.12), smoothstep(0.16, 0.48, sAmt));
           float h0 = tFbm(pBase);
           float hx = tFbm(pBase + vec2(0.16, 0.0)) - h0;
           float hy = tFbm(pBase + vec2(0.0, 0.16)) - h0;
           float bumpStr = mix(0.7, 3.45, smoothstep(0.14, 0.5, sAmt));
           normal = normalize(normal + vec3(hx * bumpStr, hy * bumpStr, 0.0));
         }`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  scene.add(mesh);

  // Winding shaded turquoise glacier meltwater river extending continuously deep into the canyon vista
  const riverPts = [];
  for (let z = 540; z >= -1460; z -= 25) {
    const rx = -940 + Math.sin(z * 0.0042) * 75;
    riverPts.push(new THREE.Vector3(rx, 17.8, z));
  }
  const rGeo = new THREE.BufferGeometry();
  const rVerts = [];
  const rUvs = [];
  const riverHalfW = 19;
  for (let i = 0; i < riverPts.length - 1; i++) {
    const p0 = riverPts[i];
    const p1 = riverPts[i + 1];
    rVerts.push(
      p0.x - riverHalfW, p0.y, p0.z,
      p0.x + riverHalfW, p0.y, p0.z,
      p1.x + riverHalfW, p1.y, p1.z,
      p0.x - riverHalfW, p0.y, p0.z,
      p1.x + riverHalfW, p1.y, p1.z,
      p1.x - riverHalfW, p1.y, p1.z
    );
    rUvs.push(0, i, 1, i, 1, i + 1, 0, i, 1, i + 1, 0, i + 1);
  }
  rGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
  rGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  rGeo.computeVertexNormals();
  const rTexCanvas = document.createElement('canvas');
  rTexCanvas.width = 128;
  rTexCanvas.height = 128;
  const rCtx = rTexCanvas.getContext('2d');
  const rGrd = rCtx.createLinearGradient(0, 0, 128, 0);
  rGrd.addColorStop(0, '#c8e4e6');
  rGrd.addColorStop(0.14, '#2a7f8c');
  rGrd.addColorStop(0.5, '#195c70');
  rGrd.addColorStop(0.86, '#2a7f8c');
  rGrd.addColorStop(1, '#c8e4e6');
  rCtx.fillStyle = rGrd;
  rCtx.fillRect(0, 0, 128, 128);
  rCtx.strokeStyle = 'rgba(255,255,255,0.22)';
  rCtx.lineWidth = 2;
  for (let y = 12; y < 128; y += 22) {
    rCtx.beginPath();
    rCtx.moveTo(22, y);
    rCtx.quadraticCurveTo(64, y + 6, 106, y);
    rCtx.stroke();
  }
  const rTex = new THREE.CanvasTexture(rTexCanvas);
  rTex.wrapS = THREE.ClampToEdgeWrapping;
  rTex.wrapT = THREE.RepeatWrapping;
  rTex.colorSpace = THREE.SRGBColorSpace;
  const riverMesh = new THREE.Mesh(
    rGeo,
    new THREE.MeshStandardMaterial({
      map: rTex,
      roughness: 0.22,
      metalness: 0.28,
    })
  );
  scene.add(riverMesh);

  return mesh;
}

// Custom GLSL Fresnel Fjord Ocean with animated ripples, sun glitter, shallow turquoise tint, and shore foam.
export function buildOceanSurface(scene) {
  const size = 9000;
  const segs = 140;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  // Store terrain depth under each water vertex for realistic shallow-water color & shoreline foam
  const pos = geo.attributes.position;
  const depthAttr = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const th = sampleTerrainHeight(x, z);
    depthAttr[i] = Math.max(-2, -th);
  }
  geo.setAttribute('aDepth', new THREE.BufferAttribute(depthAttr, 1));

  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.42, 0.34, -0.84).normalize() },
    uSunColor: { value: new THREE.Color(0xffd296) },
    uSkyHorizon: { value: new THREE.Color(0x9ec0d8) },
    uSkyZenith: { value: new THREE.Color(0x28547d) },
    uDeepColor: { value: new THREE.Color(0x0b324a) },
    uShallowColor: { value: new THREE.Color(0x247c85) },
    uFogColor: { value: new THREE.Color(0xb8cfe0) },
    uFogDensity: { value: 0.00028 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: false,
    vertexShader: `
      attribute float aDepth;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vDepth;
      void main() {
        vec3 p = position;
        float w1 = sin(p.x * 0.045 + uTime * 1.35) * cos(p.z * 0.038 + uTime * 1.1) * 0.28;
        float w2 = sin((p.x + p.z) * 0.09 - uTime * 1.9) * 0.14;
        p.y += (w1 + w2) * smoothstep(0.0, 5.0, aDepth);
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vDepth = aDepth;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyZenith;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vDepth;

      float waveHeight(vec2 p, float t) {
        float h = 0.0;
        h += sin(dot(p, vec2(0.085, 0.052)) + t * 1.35) * 0.45;
        h += sin(dot(p, vec2(-0.071, 0.118)) - t * 1.12) * 0.38;
        h += sin(dot(p, vec2(0.193, -0.141)) + t * 1.95) * 0.22;
        h += sin(dot(p, vec2(-0.276, -0.214)) - t * 2.45) * 0.14;
        h += sin(dot(p, vec2(0.461, 0.388)) + t * 3.25) * 0.08;
        return h;
      }

      void main() {
        vec2 uv = vWorldPos.xz;
        float eps = 0.55;
        float hc = waveHeight(uv, uTime);
        float hx = waveHeight(uv + vec2(eps, 0.0), uTime) - hc;
        float hz = waveHeight(uv + vec2(0.0, eps), uTime) - hc;
        vec3 N = normalize(vec3(-hx * 0.22, 1.0, -hz * 0.22));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - NdotV, 3.2);
        fresnel = clamp(0.12 + fresnel * 0.72, 0.0, 0.88);

        float shallowMix = 1.0 - smoothstep(0.5, 28.0, vDepth);
        vec3 waterBody = mix(uDeepColor, uShallowColor, shallowMix);

        vec3 R = reflect(-V, N);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, clamp(R.y * 1.5, 0.0, 1.0));
        vec3 col = mix(waterBody, skyRefl, fresnel * 0.72);

        // Silky, natural golden fjord ripple highlights (never a harsh blown-out glare patch!)
        vec3 H = normalize(uSunDir + V);
        float specBroad = pow(max(dot(N, H), 0.0), 64.0) * 0.12;
        float specSharp = pow(max(dot(N, H), 0.0), 260.0) * 0.42;
        col += uSunColor * (specBroad + specSharp);

        // Crisp coastal surf foam band
        float foamWave = sin(vDepth * 2.2 - uTime * 2.4 + hc * 1.8) * 0.5 + 0.5;
        float shoreFoam = (1.0 - smoothstep(0.0, 3.4, vDepth)) * (0.48 + 0.5 * foamWave);
        col = mix(col, vec3(0.94, 0.98, 0.99), clamp(shoreFoam, 0.0, 0.84));

        // Exponential aerial fog matching the atmospheric sky
        float dist = length(cameraPosition - vWorldPos);
        float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 1.4));
        col = mix(col, uFogColor, clamp(fogFactor, 0.0, 1.0));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0;
  scene.add(mesh);
  return { mesh, uniforms };
}

function createRunwayTexture(rwyCode) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 2048;
  const ctx = c.getContext('2d');

  // Weathered Nordic asphalt base
  ctx.fillStyle = '#2c3138';
  ctx.fillRect(0, 0, 512, 2048);

  // Tire skid & asphalt aggregate grain
  for (let i = 0; i < 4500; i++) {
    const x = (hash2(i, i * 1.7) * 512) | 0;
    const y = (hash2(i * 2.1, i * 0.4) * 2048) | 0;
    const g = 34 + ((hash2(i * 3.3, i) * 26) | 0);
    ctx.fillStyle = `rgb(${g},${g + 3},${g + 7})`;
    ctx.fillRect(x, y, 3, 6);
  }
  // Rubber touchdown streaks
  const grd = ctx.createLinearGradient(0, 1450, 0, 1820);
  grd.addColorStop(0, 'rgba(15,17,20,0)');
  grd.addColorStop(0.5, 'rgba(14,16,19,0.52)');
  grd.addColorStop(1, 'rgba(15,17,20,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(140, 1450, 232, 370);

  // Crisp edge lines
  ctx.fillStyle = '#e5e1d5';
  ctx.fillRect(22, 20, 10, 2008);
  ctx.fillRect(480, 20, 10, 2008);

  // Threshold piano keys (both ends)
  for (const baseY of [38, 1890]) {
    for (let k = 0; k < 8; k++) {
      const kx = 54 + k * 52;
      if (k === 3 || k === 4) continue;
      ctx.fillRect(kx, baseY, 28, 118);
    }
  }

  // Runway numbers
  ctx.save();
  ctx.fillStyle = '#ede8dc';
  ctx.font = 'bold 96px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(rwyCode.replace('RWY ', ''), 256, 1835);
  ctx.translate(256, 225);
  ctx.rotate(Math.PI);
  ctx.fillText('18', 0, 0);
  ctx.restore();

  // Touchdown aiming bars
  ctx.fillRect(110, 1570, 56, 140);
  ctx.fillRect(346, 1570, 56, 140);
  ctx.fillRect(110, 340, 56, 140);
  ctx.fillRect(346, 340, 56, 140);

  // Centerline dashes
  for (let y = 310; y < 1740; y += 118) {
    ctx.fillRect(248, y, 16, 66);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildAirfieldsAndLandmarks(scene) {
  const papiBanks = [];
  let lighthouseBeam = null;
  let windsockMesh = null;
  let towerBeacon = null;

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.65 });
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x384654, roughness: 0.58, metalness: 0.3 });
  const redTimberMat = new THREE.MeshStandardMaterial({ color: 0xc23e2a, roughness: 0.72 });
  const ochreTimberMat = new THREE.MeshStandardMaterial({ color: 0xd99636, roughness: 0.72 });
  const spruceWoodMat = new THREE.MeshStandardMaterial({ color: 0x2a6658, roughness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xb5e2f5,
    emissive: 0x4b87a8,
    emissiveIntensity: 0.75,
    roughness: 0.14,
    metalness: 0.65,
  });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0xffd58a,
    emissive: 0xffae45,
    emissiveIntensity: 1.2,
    roughness: 0.3,
  });

  // 1. Runways + Edge Lights + PAPI Glideslope Indicators
  for (const rwy of RUNWAYS) {
    const tex = createRunwayTexture(rwy.rwyCode);
    const rwyMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(rwy.width, rwy.length),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.05 })
    );
    rwyMesh.rotation.x = -Math.PI / 2;
    rwyMesh.position.set(rwy.x, rwy.y + 0.08, rwy.z);
    rwyMesh.receiveShadow = true;
    scene.add(rwyMesh);

    // Asphalt shoulder / apron pad
    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(rwy.width + 12, 0.4, rwy.length + 14),
      new THREE.MeshStandardMaterial({ color: 0x3b4147, roughness: 0.92 })
    );
    apron.position.set(rwy.x, rwy.y - 0.14, rwy.z);
    apron.receiveShadow = true;
    scene.add(apron);

    // Runway edge lights & green threshold lights
    const edgeGeo = new THREE.SphereGeometry(0.38, 8, 6);
    const whiteBulb = new THREE.MeshBasicMaterial({ color: 0xffecc2 });
    const greenBulb = new THREE.MeshBasicMaterial({ color: 0x45f59c });
    const redBulb = new THREE.MeshBasicMaterial({ color: 0xff4b3a });

    const halfL = rwy.length * 0.5;
    for (let zOff = -halfL + 10; zOff <= halfL - 10; zOff += 34) {
      for (const side of [-1, 1]) {
        const bulb = new THREE.Mesh(edgeGeo, Math.abs(zOff) > halfL - 35 ? (zOff > 0 ? greenBulb : redBulb) : whiteBulb);
        bulb.position.set(rwy.x + side * (rwy.width * 0.5 + 2.4), rwy.y + 0.42, rwy.z + zOff);
        scene.add(bulb);
      }
    }

    // Working 4-light PAPI Glideslope Bank (left of south threshold)
    if (rwy.hasPapi) {
      const papiLights = [];
      for (let p = 0; p < 4; p++) {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.5), slateMat);
        const px = rwy.x - rwy.width * 0.5 - 8 - p * 3.4;
        const pz = rwy.thresholdZ - 55;
        housing.position.set(px, rwy.y + 0.75, pz);
        scene.add(housing);

        const lampMat = new THREE.MeshBasicMaterial({ color: p < 2 ? 0xffffff : 0xff3b2d });
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), lampMat);
        lamp.position.set(px, rwy.y + 1.05, pz + 0.75);
        scene.add(lamp);
        papiLights.push(lampMat);
      }
      papiBanks.push({ runway: rwy, lights: papiLights });
    }

    // Valvik Control Tower, Arched Hangars, Apron Taxiway, & Windsock
    if (rwy.hasTower) {
      // Apron connector pad
      const ramp = new THREE.Mesh(
        new THREE.BoxGeometry(62, 0.36, 210),
        new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.9 })
      );
      ramp.position.set(rwy.x + 54, rwy.y - 0.1, rwy.z - 12);
      ramp.receiveShadow = true;
      scene.add(ramp);

      // Bright Articulated Nordic Control Tower (taller shaft, glowing panoramic cyan cab, catwalk & radar spire!)
      const towerGroup = new THREE.Group();
      towerGroup.position.set(rwy.x + 52, rwy.y, rwy.z - 68);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 8.2, 23, 12), whiteMat);
      base.position.y = 11.5;
      base.castShadow = true;
      base.receiveShadow = true;
      towerGroup.add(base);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 6.9, 3.2, 12), redTimberMat);
      band.position.y = 18.0;
      towerGroup.add(band);

      const catwalk = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 9.8, 0.8, 12), whiteMat);
      catwalk.position.y = 23.0;
      towerGroup.add(catwalk);

      const brightCabMat = new THREE.MeshStandardMaterial({
        color: 0xbef0ff,
        emissive: 0x5cc4f0,
        emissiveIntensity: 0.95,
        roughness: 0.12,
        metalness: 0.55,
      });
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 6.8, 6.0, 12), brightCabMat);
      cab.position.y = 26.2;
      cab.castShadow = true;
      towerGroup.add(cab);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(10.4, 3.4, 12), whiteMat);
      roof.position.y = 30.8;
      roof.castShadow = true;
      towerGroup.add(roof);

      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 6.5, 8), redTimberMat);
      spire.position.y = 34.8;
      towerGroup.add(spire);

      towerBeacon = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x6dffb3 })
      );
      towerBeacon.position.y = 38.4;
      towerGroup.add(towerBeacon);
      scene.add(towerGroup);

      // Two Arched Aviation Hangars with lit warm interior doors
      for (const hz of [-12, 42]) {
        const hGroup = new THREE.Group();
        hGroup.position.set(rwy.x + 68, rwy.y, hz);
        const walls = new THREE.Mesh(new THREE.BoxGeometry(30, 10, 36), whiteMat);
        walls.position.y = 5;
        walls.castShadow = true;
        walls.receiveShadow = true;
        hGroup.add(walls);

        const arch = new THREE.Mesh(
          new THREE.CylinderGeometry(15, 15, 36, 16, 1, false, 0, Math.PI),
          slateMat
        );
        arch.rotation.x = Math.PI / 2;
        arch.rotation.z = Math.PI / 2;
        arch.scale.set(0.45, 1, 1);
        arch.position.y = 10;
        arch.castShadow = true;
        hGroup.add(arch);

        const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(24, 7.6), warmWindowMat);
        doorGlow.rotation.y = -Math.PI / 2;
        doorGlow.position.set(-15.1, 4.0, 0);
        hGroup.add(doorGlow);

        const trimStripe = new THREE.Mesh(new THREE.BoxGeometry(30.4, 1.5, 36.4), redTimberMat);
        trimStripe.position.y = 9.3;
        hGroup.add(trimStripe);
        scene.add(hGroup);
      }

      // Taxiway yellow centerlines & apron fuel depot at Valvik Harbor Strip
      const yellowLineMat = new THREE.MeshBasicMaterial({ color: 0xf0be4a });
      const taxiMain = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 180), yellowLineMat);
      taxiMain.rotation.x = -Math.PI / 2;
      taxiMain.position.set(rwy.x + 36, rwy.y + 0.12, rwy.z - 12);
      scene.add(taxiMain);
      for (const tz of [-65, 18, 82]) {
        const stub = new THREE.Mesh(new THREE.PlaneGeometry(24, 1.1), yellowLineMat);
        stub.rotation.x = -Math.PI / 2;
        stub.position.set(rwy.x + 25, rwy.y + 0.12, tz);
        scene.add(stub);
      }

      // Aviation Fuel Tanks & Beacon Mast beside Hangar 2
      const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 11, 12), whiteMat);
      fuelTank.rotation.z = Math.PI / 2;
      fuelTank.position.set(rwy.x + 56, rwy.y + 2.6, 86);
      fuelTank.castShadow = true;
      scene.add(fuelTank);
      const fuelBand = new THREE.Mesh(new THREE.CylinderGeometry(2.46, 2.46, 2.2, 12), ochreTimberMat);
      fuelBand.rotation.z = Math.PI / 2;
      fuelBand.position.set(rwy.x + 56, rwy.y + 2.6, 86);
      scene.add(fuelBand);

      // Parked static bush floatplane on Valvik apron beside Hangar 1 for living airfield scale
      const parked = new THREE.Group();
      parked.position.set(rwy.x + 41, rwy.y + 1.4, -18);
      parked.rotation.y = -1.95;
      const pFuse = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.35, 8.2), ochreTimberMat);
      parked.add(pFuse);
      const pWing = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.28, 1.8), whiteMat);
      pWing.position.set(0, 0.88, -0.4);
      parked.add(pWing);
      const pTail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 1.0), redTimberMat);
      pTail.position.set(0, 0.6, 3.6);
      parked.add(pTail);
      const pFin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.8, 1.4), redTimberMat);
      pFin.position.set(0, 1.4, 3.6);
      parked.add(pFin);
      scene.add(parked);

      // Animated Windsock Pole
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 10, 8), whiteMat);
      pole.position.set(rwy.x - 32, rwy.y + 5, rwy.z + 110);
      scene.add(pole);

      const sockGeo = new THREE.ConeGeometry(1.15, 5.8, 10, 1, true);
      sockGeo.rotateX(Math.PI / 2);
      sockGeo.translate(0, 0, 2.9);
      windsockMesh = new THREE.Mesh(
        sockGeo,
        new THREE.MeshStandardMaterial({ color: 0xff6229, side: THREE.DoubleSide, roughness: 0.6 })
      );
      windsockMesh.position.set(rwy.x - 32, rwy.y + 9.4, rwy.z + 110);
      scene.add(windsockMesh);
    }
  }

  // 2. Iconic Red-and-White Striped Headland Lighthouse + Rotating Volumetric Light Beam
  {
    const lx = LANDMARKS.lighthouse.x;
    const lz = LANDMARKS.lighthouse.z;
    const ly = sampleTerrainHeight(lx, lz);
    const lh = new THREE.Group();
    lh.position.set(lx, ly - 1, lz);
    for (let s = 0; s < 5; s++) {
      const seg = new THREE.Mesh(
        new THREE.CylinderGeometry(3.3 - s * 0.28, 3.6 - s * 0.28, 5.4, 12),
        s % 2 === 0 ? whiteMat : redTimberMat
      );
      seg.position.y = 2.7 + s * 5.4;
      seg.castShadow = true;
      lh.add(seg);
    }
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 3.6, 10), warmWindowMat);
    lantern.position.y = 28.5;
    lh.add(lantern);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.9, 2.8, 10), slateMat);
    cap.position.y = 31.6;
    lh.add(cap);

    // Translucent volumetric lighthouse beam
    const beamGeo = new THREE.ConeGeometry(18, 170, 16, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    beamGeo.translate(0, 0, 85);
    lighthouseBeam = new THREE.Mesh(
      beamGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffe3a3,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    lighthouseBeam.position.y = 28.5;
    lh.add(lighthouseBeam);
    scene.add(lh);
  }

  // 3. Fjord Red Steel Suspension Bridge spanning the northern channel (z = -740)
  {
    const bz = LANDMARKS.bridgeZ;
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xb03c2b, roughness: 0.55, metalness: 0.35 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3b4249, roughness: 0.8 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(580, 3.8, 14), deckMat);
    deck.position.set(0, 42, bz);
    deck.castShadow = true;
    scene.add(deck);

    for (const tx of [-145, 145]) {
      for (const tzOff of [-6.5, 6.5]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(5.5, 118, 5.5), bridgeMat);
        leg.position.set(tx, 54, bz + tzOff);
        leg.castShadow = true;
        scene.add(leg);
      }
      const crossTop = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 18), bridgeMat);
      crossTop.position.set(tx, 104, bz);
      scene.add(crossTop);
      const crossMid = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 18), bridgeMat);
      crossMid.position.set(tx, 72, bz);
      scene.add(crossMid);
    }

    // Suspension cables (catenary approximation)
    for (const side of [-6.5, 6.5]) {
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const x = -280 + u * 560;
        let y;
        if (Math.abs(x) <= 145) {
          const n = x / 145;
          y = 48 + n * n * 60;
        } else {
          const n = (Math.abs(x) - 145) / 135;
          y = 108 - n * 64;
        }
        pts.push(new THREE.Vector3(x, y, bz + side));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.9, 6, false), bridgeMat);
      scene.add(cable);
    }
  }

  // 4. Nordic Harbor Cottages, Piers, Fishing Trawlers & Sailboats along Valvik Bay
  {
    const cobaltTimberMat = new THREE.MeshStandardMaterial({ color: 0x2a567d, roughness: 0.7 });
    const cottageMats = [redTimberMat, ochreTimberMat, whiteMat, spruceWoodMat, cobaltTimberMat];
    const roofMats = [slateMat, redTimberMat, slateMat];
    const houseSpots = [
      [148, 140], [176, 115], [160, 82], [198, 92], [152, -110], [186, -134],
      [212, -98], [134, -155], [168, -182], [220, 48], [242, 16], [195, -45],
      [142, 178], [174, 162], [206, 144], [234, 118], [122, 205], [156, 214],
      [126, -198], [162, -225], [202, -168], [236, -132], [252, -62], [260, -18],
      [-132, 165], [-162, 130], [-146, 95], [-128, -95], [-164, -120], [-186, -72],
      [-118, 202], [-150, 192], [-184, 158], [-196, 112], [-178, -22], [-142, -156],
    ];
    houseSpots.forEach(([hx, hz], idx) => {
      const hy = sampleTerrainHeight(hx, hz);
      if (hy < 2.4) return;
      const g = new THREE.Group();
      const s = 0.85 + (idx % 3) * 0.16;
      g.position.set(hx, hy - 0.5, hz);
      g.rotation.y = (idx * 0.72) % (Math.PI * 2);
      g.scale.setScalar(s);
      const body = new THREE.Mesh(new THREE.BoxGeometry(11, 6.5, 9), cottageMats[idx % cottageMats.length]);
      body.position.y = 3.25;
      body.castShadow = true;
      g.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(8.6, 4.4, 4), roofMats[idx % roofMats.length]);
      roof.position.y = 8.6;
      roof.rotation.y = Math.PI / 4;
      roof.castShadow = true;
      g.add(roof);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), warmWindowMat);
      win.position.set(0, 3.4, 4.58);
      g.add(win);
      scene.add(g);
    });

    // Grounded coastal timber docks, harbor trawlers & white fjord sailboats along Valvik Bay
    const timberDockMat = new THREE.MeshStandardMaterial({ color: 0x7a5b3e, roughness: 0.88 });
    for (const [dx, dz, rot] of [[155, 250, 0.2], [225, 210, -0.15], [-138, 245, -0.25]]) {
      const dock = new THREE.Mesh(new THREE.BoxGeometry(7.5, 2.2, 46), timberDockMat);
      dock.position.set(dx, 1.3, dz);
      dock.rotation.y = rot;
      scene.add(dock);
    }
    for (const [bx, bz, brot] of [[176, 268, 0.55], [244, 224, -0.4], [-42, -540, 1.2], [-152, 272, 0.35]]) {
      const boat = new THREE.Group();
      boat.position.set(bx, 1.0, bz);
      boat.rotation.y = brot;
      const hull = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.0, 18), redTimberMat);
      boat.add(hull);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.8, 6.4), whiteMat);
      cabin.position.set(0, 3.0, -2.5);
      boat.add(cabin);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 8, 6), whiteMat);
      mast.position.set(0, 6.8, 1.5);
      boat.add(mast);
      scene.add(boat);
    }
    // Crisp white Nordic fjord sailboats gliding in Valvik Bay + coastal mail ferry passing under the red suspension bridge
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, side: THREE.DoubleSide, roughness: 0.65 });
    for (const [sx, sz, srot] of [[84, 340, 0.4], [-96, 365, -0.5], [110, -490, 0.9]]) {
      const sb = new THREE.Group();
      sb.position.set(sx, 0.9, sz);
      sb.rotation.y = srot;
      const sHull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 11.5), whiteMat);
      sb.add(sHull);
      const sMast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 13, 6), slateMat);
      sMast.position.y = 6.8;
      sb.add(sMast);
      const sailGeo = new THREE.ConeGeometry(4.2, 10.8, 3);
      sailGeo.scale(0.12, 1, 1);
      const sail = new THREE.Mesh(sailGeo, sailMat);
      sail.position.set(0, 7.2, 1.8);
      sb.add(sail);
      scene.add(sb);
    }
    // Red-and-white Nordic coastal ferry cruising through the northern strait beneath the suspension bridge
    const ferry = new THREE.Group();
    ferry.position.set(-28, 1.2, -700);
    ferry.rotation.y = 0.28;
    const fHull = new THREE.Mesh(new THREE.BoxGeometry(11, 4.4, 34), redTimberMat);
    ferry.add(fHull);
    const fDeck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 20), whiteMat);
    fDeck.position.set(0, 4.6, -2);
    ferry.add(fDeck);
    const fBridge = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.2, 7.2), glassMat);
    fBridge.position.set(0, 8.2, -5.5);
    ferry.add(fBridge);
    const fFunnel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.9, 5.5, 10), ochreTimberMat);
    fFunnel.position.set(0, 9.4, 3.5);
    ferry.add(fFunnel);
    const fWake = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 48),
      new THREE.MeshBasicMaterial({ color: 0xecf7fa, transparent: true, opacity: 0.45 })
    );
    fWake.rotation.x = -Math.PI / 2;
    fWake.position.set(0, -0.7, 36);
    ferry.add(fWake);
    scene.add(ferry);
  }

  // 5. Dense Instanced Multi-Tiered Nordic Spruce Forests (Zero Floating Cliff Trees!) + Canyon Granite Boulders
  {
    const treePositions = [];
    for (let i = 0; i < 4200; i++) {
      const tx = (hash2(i * 1.37, 9.1) - 0.5) * 3300;
      const tz = (hash2(4.7, i * 2.19) - 0.5) * 3300;
      const ty = sampleTerrainHeight(tx, tz);
      if (ty < 4.8 || ty > 128) continue;

      // Never place trees on steep western canyon cliff walls (keep canyon valley floor clean!)
      if (tx < -560 && ty > 26) continue;

      // Keep clear of all runway safety boxes & aprons
      let clear = true;
      for (const rwy of RUNWAYS) {
        if (Math.abs(tx - rwy.x) < rwy.width * 0.5 + 88 && Math.abs(tz - rwy.z) < rwy.length * 0.5 + 78) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      // Strict 4-way ground slope filter so zero trees ever float on cliffs or ridges
      const hpx = sampleTerrainHeight(tx + 9, tz);
      const hmx = sampleTerrainHeight(tx - 9, tz);
      const hpz = sampleTerrainHeight(tx, tz + 9);
      const hmz = sampleTerrainHeight(tx, tz - 9);
      const maxDiff = Math.max(Math.abs(hpx - ty), Math.abs(hmx - ty), Math.abs(hpz - ty), Math.abs(hmz - ty));
      if (maxDiff > 3.5) continue;

      treePositions.push({ x: tx, y: ty, z: tz, s: 0.72 + hash2(i, i * 0.5) * 0.95 });
      if (treePositions.length >= 1550) break;
    }

    const trunkGeo = new THREE.CylinderGeometry(0.55, 0.95, 6.2, 5);
    const lowerGeo = new THREE.ConeGeometry(4.9, 10.8, 6);
    const upperGeo = new THREE.ConeGeometry(3.4, 9.0, 6);

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.95 });
    const pineMat1 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const pineMat2 = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
    const lowers = new THREE.InstancedMesh(lowerGeo, pineMat1, treePositions.length);
    const uppers = new THREE.InstancedMesh(upperGeo, pineMat2, treePositions.length);
    lowers.castShadow = true;
    uppers.castShadow = true;

    const paletteLow = [new THREE.Color(0x1a4635), new THREE.Color(0x22543d), new THREE.Color(0x285f42)];
    const paletteTop = [new THREE.Color(0x265e46), new THREE.Color(0x316d4c), new THREE.Color(0x3b7a53)];

    const dummy = new THREE.Object3D();
    treePositions.forEach((t, idx) => {
      // Plant trunk root cleanly into terrain slope
      dummy.position.set(t.x, t.y + 1.9 * t.s, t.z);
      dummy.scale.setScalar(t.s);
      dummy.rotation.y = idx * 1.1;
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(t.x, t.y + 8.0 * t.s, t.z);
      dummy.updateMatrix();
      lowers.setMatrixAt(idx, dummy.matrix);
      lowers.setColorAt(idx, paletteLow[idx % paletteLow.length]);

      dummy.position.set(t.x, t.y + 13.6 * t.s, t.z);
      dummy.updateMatrix();
      uppers.setMatrixAt(idx, dummy.matrix);
      uppers.setColorAt(idx, paletteTop[idx % paletteTop.length]);
    });
    lowers.instanceColor.needsUpdate = true;
    uppers.instanceColor.needsUpdate = true;
    scene.add(trunks, lowers, uppers);

    // Instanced Canyon Riverbank Red-Granite Boulders (strictly seated on flat valley floor — zero floating cliff rocks!)
    const boulders = [];
    for (let b = 0; b < 140; b++) {
      const bx = -1080 + hash2(b * 3.1, 8.7) * 280;
      const bz = -780 + hash2(2.4, b * 4.3) * 1160;
      const by = sampleTerrainHeight(bx, bz);
      if (by < 18.2 || by > 25.5) continue;
      if (Math.hypot(bx + 975, bz + 260) < 42) continue;
      const bSlope = Math.max(Math.abs(sampleTerrainHeight(bx + 6, bz) - by), Math.abs(sampleTerrainHeight(bx, bz + 6) - by));
      if (bSlope > 2.2) continue;
      boulders.push({ x: bx, y: by, z: bz, s: 1.8 + hash2(b, 1.9) * 3.4 });
    }
    const rockGeo = new THREE.DodecahedronGeometry(1, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x9c6042, roughness: 0.94, flatShading: true });
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, boulders.length);
    rockInst.castShadow = true;
    rockInst.receiveShadow = true;
    boulders.forEach((r, idx) => {
      dummy.position.set(r.x, r.y + r.s * 0.12, r.z);
      dummy.scale.set(r.s * 1.35, r.s * 0.72, r.s);
      dummy.rotation.set(idx * 0.4, idx * 1.3, idx * 0.2);
      dummy.updateMatrix();
      rockInst.setMatrixAt(idx, dummy.matrix);
    });
    scene.add(rockInst);
  }

  return {
    updateLandmarks(dt, timeSec, aircraftPos, windDirRad, windKt) {
      if (lighthouseBeam) {
        lighthouseBeam.rotation.y = timeSec * 0.55;
      }
      if (towerBeacon) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);
        towerBeacon.scale.setScalar(0.85 + pulse * 0.45);
      }
      if (windsockMesh) {
        windsockMesh.rotation.y = windDirRad + Math.sin(timeSec * 5.2) * 0.14;
        const droop = Math.max(0.05, 0.58 - (windKt / 24) * 0.5);
        windsockMesh.rotation.x = droop + Math.sin(timeSec * 7.8) * 0.05;
      }

      // Live PAPI 3-degree glideslope indicator (4 white = too high, 2W/2R = on path, 4 red = too low)
      for (const bank of papiBanks) {
        const rwy = bank.runway;
        const dz = Math.max(25, aircraftPos.z - (rwy.thresholdZ - 55));
        const dy = aircraftPos.y - rwy.y;
        const angleDeg = (Math.atan2(dy, dz) * 180) / Math.PI;
        const thresholds = [2.4, 2.8, 3.2, 3.6];
        for (let i = 0; i < 4; i++) {
          bank.lights[i].color.setHex(angleDeg >= thresholds[i] ? 0xfff8e6 : 0xff3629);
        }
      }
    },
  };
}
