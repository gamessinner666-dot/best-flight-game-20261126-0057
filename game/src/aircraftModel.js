// Sculpted 3D aircraft assemblies: flagship V-48 CORMORANT twin-turboprop T-tail amphib, V-62 TERN, and V-40 SHEARWATER.
import * as THREE from 'three';

function createGlowHaloTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const grd = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grd.addColorStop(0, 'rgba(255,255,255,1.0)');
  grd.addColorStop(0.28, `rgba(${r},${g},${b},0.94)`);
  grd.addColorStop(0.65, `rgba(${r},${g},${b},0.3)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNavHalo(hex, scale) {
  const spr = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowHaloTexture(hex),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  spr.scale.set(scale, scale, 1);
  return spr;
}

// Lathe-aware hull livery texture: in Three.js LatheGeometry rotated +90 deg X, U wraps circumference (0/1=belly, 0.25/0.75=flanks, 0.5=dorsal spine) and V runs nose->tail!
export function createLatheHullTexture(airframe) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  const baseHex = '#' + airframe.colors.fuselage.toString(16).padStart(6, '0');
  const accentHex = '#' + airframe.colors.accent.toString(16).padStart(6, '0');
  const trimHex = '#' + airframe.colors.trim.toString(16).padStart(6, '0');
  const bellyHex = '#' + airframe.colors.belly.toString(16).padStart(6, '0');

  // Satin aviation ivory upper hull
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 1024, 512);

  // Deep maritime cobalt-navy amphibious boat-hull belly (U near 0 and 1)
  ctx.fillStyle = bellyHex;
  ctx.fillRect(0, 0, 224, 512);
  ctx.fillRect(800, 0, 224, 512);

  // Crisp vermilion rescue speed cheatlines along port & starboard flanks (U ~ 0.22..0.28 and 0.72..0.78)
  ctx.fillStyle = accentHex;
  ctx.fillRect(224, 0, 44, 512);
  ctx.fillRect(756, 0, 44, 512);

  // Slender golden trim pinstripe above cheatline
  ctx.fillStyle = trimHex;
  ctx.fillRect(268, 0, 14, 512);
  ctx.fillRect(742, 0, 14, 512);

  // Cobalt dorsal anti-glare & spine fairing stripe leading smoothly into the T-tail fin (U ~ 0.50)
  ctx.fillStyle = bellyHex;
  ctx.fillRect(492, 0, 40, 512);

  // Subtle horizontal bulkhead panel rings along length (V)
  ctx.strokeStyle = 'rgba(20, 28, 38, 0.14)';
  ctx.lineWidth = 2;
  for (let y = 48; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createAircraftTextures(airframe) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d');

  const baseHex = '#' + airframe.colors.fuselage.toString(16).padStart(6, '0');
  const accentHex = '#' + airframe.colors.accent.toString(16).padStart(6, '0');
  const trimHex = '#' + airframe.colors.trim.toString(16).padStart(6, '0');
  const bellyHex = '#' + airframe.colors.belly.toString(16).padStart(6, '0');

  // Clean satin maritime hull livery (3D recessed cabin windows & tail stencils live on geometry so Lathe UV never distorts them!)
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 1024, 512);
  ctx.fillStyle = bellyHex;
  ctx.fillRect(0, 326, 1024, 186);

  // Sleek tapered speed cheatlines along fuselage flanks
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 268, 1024, 58);
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 248, 1024, 20);
  ctx.fillRect(0, 322, 1024, 12);

  // Subtle metallic panel seams & rivets
  ctx.strokeStyle = 'rgba(20, 28, 38, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 1024; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(18, 26, 34, 0.22)';
  for (let y = 40; y < 512; y += 64) {
    for (let x = 12; x < 1024; x += 22) {
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createPropDiscTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;

  const grd = ctx.createRadialGradient(cx, cy, 10, cx, cy, 124);
  grd.addColorStop(0, 'rgba(30, 34, 40, 0.0)');
  grd.addColorStop(0.25, 'rgba(34, 38, 44, 0.24)');
  grd.addColorStop(0.84, 'rgba(42, 48, 54, 0.14)');
  grd.addColorStop(0.91, 'rgba(248, 194, 82, 0.72)');
  grd.addColorStop(0.96, 'rgba(248, 194, 82, 0.42)');
  grd.addColorStop(1, 'rgba(248, 194, 82, 0.0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  for (let b = 0; b < 4; b++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((b * Math.PI * 2) / 4);
    ctx.fillStyle = 'rgba(24, 28, 34, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 120, -0.18, 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// True multi-station lofted tapered & swept cambered airfoil half-wing (thick wide root -> slender swept tip!)
function buildLoftedTaperedWing(halfSpan, rootChord, tipChord, rootThick, tipThick, sweepZ, dihedralY, mirrorX = 1) {
  const segsSpan = 10;
  const segsAirfoil = 16;
  const verts = [];
  const uvs = [];
  const indices = [];

  for (let s = 0; s <= segsSpan; s++) {
    const t = s / segsSpan;
    const x = mirrorX * t * halfSpan;
    const chord = rootChord + (tipChord - rootChord) * Math.pow(t, 0.92);
    const thick = rootThick + (tipThick - rootThick) * t;
    const zLead = -chord * 0.42 + sweepZ * t;
    const yOff = dihedralY * t;

    for (let a = 0; a <= segsAirfoil; a++) {
      const phi = (a / segsAirfoil) * Math.PI * 2;
      // NACA-style smooth cambered airfoil loop
      const xc = 0.5 * (1 - Math.cos(phi)); // 0 at LE -> 1 at TE -> 0 at LE
      const yt = 5 * thick * (0.2969 * Math.sqrt(Math.max(0.0001, xc)) - 0.126 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1015 * Math.pow(xc, 4));
      const camber = 0.045 * chord * Math.sin(xc * Math.PI);
      const signY = Math.sin(phi) >= 0 ? 1 : -1;
      const py = yOff + camber + signY * yt * chord;
      const pz = zLead + xc * chord;

      verts.push(x, py, pz);
      uvs.push(t, a / segsAirfoil);
    }
  }

  const stride = segsAirfoil + 1;
  for (let s = 0; s < segsSpan; s++) {
    for (let a = 0; a < segsAirfoil; a++) {
      const i0 = s * stride + a;
      const i1 = i0 + 1;
      const i2 = (s + 1) * stride + a;
      const i3 = i2 + 1;
      if (mirrorX > 0) {
        indices.push(i0, i2, i1, i1, i2, i3);
      } else {
        indices.push(i0, i1, i2, i1, i3, i2);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildAirfoilWingGeometry(span, chord, thickness) {
  const shape = new THREE.Shape();
  shape.moveTo(-chord * 0.5, 0);
  shape.bezierCurveTo(-chord * 0.48, thickness * 0.85, -chord * 0.12, thickness * 0.92, chord * 0.5, 0.01);
  shape.bezierCurveTo(chord * 0.12, -thickness * 0.14, -chord * 0.35, -thickness * 0.24, -chord * 0.5, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -span * 0.5);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function buildSweptFinGeometry(height, rootChord, tipChord, sweepBack, thickness) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(rootChord, 0);
  shape.lineTo(rootChord - (rootChord - tipChord) * 0.25 + sweepBack * 0.2, height);
  shape.lineTo(sweepBack, height);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  geo.translate(-rootChord * 0.5, 0, -thickness * 0.5);
  // Rotate -90 deg Y so +X maps cleanly to +Z (aft) — every vertical fin, rudder & winglet sweeps sleekly BACKWARD!
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildPropellerUnit(propDiscMat, spinnerMat, bladeMat, bladeCount = 4, radius = 1.48) {
  const group = new THREE.Group();
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.78, 14), spinnerMat);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -0.36;
  group.add(spinner);

  const bladeGeo = new THREE.BoxGeometry(0.13, radius * 0.95, 0.035);
  const tipGeo = new THREE.BoxGeometry(0.135, 0.16, 0.04);
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xf4be4a, roughness: 0.35 });
  for (let i = 0; i < bladeCount; i++) {
    const bWrap = new THREE.Group();
    bWrap.rotation.z = (i * Math.PI * 2) / bladeCount;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = radius * 0.48;
    blade.rotation.y = 0.24;
    bWrap.add(blade);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.y = radius * 0.9;
    tip.rotation.y = 0.24;
    bWrap.add(tip);
    group.add(bWrap);
  }

  const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), propDiscMat);
  disc.position.z = -0.04;
  group.add(disc);
  return { group, disc };
}

// Sculpted Flagship Builder: V-48 CORMORANT — Compound-Curved Twin-Turboprop T-Tail Amphibious Courier
function buildCormorantFlagship(airframe) {
  const root = new THREE.Group();
  const hullTex = createLatheHullTexture(airframe);

  const fuseMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    roughness: 0.3,
    metalness: 0.34,
  });
  const ivoryMat = new THREE.MeshStandardMaterial({
    color: 0xf5f0e6,
    roughness: 0.36,
    metalness: 0.24,
  });
  const navyMat = new THREE.MeshStandardMaterial({
    color: 0x163959,
    roughness: 0.32,
    metalness: 0.38,
  });
  const vermilionMat = new THREE.MeshStandardMaterial({
    color: 0xe35424,
    roughness: 0.34,
    metalness: 0.28,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0x9aa8b8,
    roughness: 0.24,
    metalness: 0.85,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x242e38,
    roughness: 0.36,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x173147,
    emissive: 0xffa640,
    emissiveIntensity: 0.16,
    roughness: 0.08,
    metalness: 0.86,
    transparent: true,
    opacity: 0.9,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x191d22, roughness: 0.92 });
  const propDiscMat = new THREE.MeshBasicMaterial({
    map: createPropDiscTexture(),
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Compound-Curved Streamlined Amphibious Boat-Hull Fuselage (smooth 24-segment Lathe, terminates cleanly inside the T-tail base!)
  const hullProfile = [
    new THREE.Vector2(0.01, -5.55),
    new THREE.Vector2(0.32, -5.32),
    new THREE.Vector2(0.66, -4.55),
    new THREE.Vector2(0.94, -3.15),
    new THREE.Vector2(1.06, -1.25),
    new THREE.Vector2(1.02, 0.95),
    new THREE.Vector2(0.76, 2.75),
    new THREE.Vector2(0.42, 4.35),
    new THREE.Vector2(0.18, 5.15),
    new THREE.Vector2(0.01, 5.28),
  ];
  const hullGeo = new THREE.LatheGeometry(hullProfile, 24);
  hullGeo.rotateX(Math.PI / 2);
  hullGeo.scale(0.88, 1.08, 1.0);
  const hullMesh = new THREE.Mesh(hullGeo, fuseMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  root.add(hullMesh);

  // Sleek 3D recessed side cabin windows + dorsal tail-fin fillet fairing
  for (const side of [-1, 1]) {
    for (const wz of [-0.55, 0.35, 1.25]) {
      const wFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.56), darkMetalMat);
      wFrame.position.set(side * 0.86, 0.36, wz);
      root.add(wFrame);
      const wPane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.44), glassMat);
      wPane.position.set(side * 0.87, 0.36, wz);
      root.add(wPane);
    }
  }
  const dorsalFillet = new THREE.Mesh(buildSweptFinGeometry(1.15, 2.6, 0.3, 1.9, 0.26), navyMat);
  dorsalFillet.position.set(0, 0.42, 3.15);
  root.add(dorsalFillet);

  // Sculpted maritime keel chine along lower belly + radar nose cap
  const noseCap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), navyMat);
  noseCap.scale.set(0.88, 0.92, 1.65);
  noseCap.position.set(0, -0.04, -5.18);
  root.add(noseCap);

  // Curved Panoramic Cockpit Greenhouse with structural dark-alloy canopy ribs
  const canopyGeo = new THREE.SphereGeometry(0.86, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54);
  const canopyMesh = new THREE.Mesh(canopyGeo, glassMat);
  canopyMesh.scale.set(0.92, 0.82, 2.45);
  canopyMesh.position.set(0, 0.58, -2.18);
  root.add(canopyMesh);

  for (const rz of [-3.15, -2.25, -1.25]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.03, 6, 18, Math.PI), darkMetalMat);
    rib.position.set(0, 0.58, rz);
    rib.scale.set(0.98, 0.86, 1);
    root.add(rib);
  }

  // Smooth aerodynamic wing-root dorsal pylon saddle
  const wingPylon = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.72, 3.1), navyMat);
  wingPylon.position.set(0, 0.96, -0.55);
  root.add(wingPylon);

  // 2. TRUE LOFTED TAPERED SWEPT HIGH-WINGS + BLENDED WINGLETS + AMPHIBIOUS WINGTIP PONTOONS!
  const halfSpan = 7.6;
  const wingY = 1.12;
  const wingZ = -0.65;

  const rightWing = new THREE.Mesh(buildLoftedTaperedWing(halfSpan, 2.45, 1.05, 0.16, 0.12, 0.85, 0.24, 1), ivoryMat);
  rightWing.position.set(0, wingY, wingZ);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  root.add(rightWing);

  const leftWing = new THREE.Mesh(buildLoftedTaperedWing(halfSpan, 2.45, 1.05, 0.16, 0.12, 0.85, 0.24, -1), ivoryMat);
  leftWing.position.set(0, wingY, wingZ);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  root.add(leftWing);

  // Swept painted wingtip rescue bands, blended upward winglets & underwing pontoon floats
  const ailerons = [];
  const flaps = [];

  for (const side of [-1, 1]) {
    // Rescue vermilion outer wing band
    const tipBand = new THREE.Mesh(buildLoftedTaperedWing(1.45, 1.28, 1.04, 0.14, 0.12, 0.18, 0.06, side), vermilionMat);
    tipBand.position.set(side * (halfSpan - 1.48), wingY + 0.19, wingZ + 0.68);
    root.add(tipBand);

    // Swept sculpted winglet blade
    const winglet = new THREE.Mesh(buildSweptFinGeometry(0.96, 1.05, 0.42, 0.48, 0.08), navyMat);
    winglet.position.set(side * (halfSpan - 0.05), wingY + 0.24, wingZ + 0.88);
    winglet.rotation.z = side * -0.26;
    winglet.castShadow = true;
    root.add(winglet);

    // Sleek underwing amphibious pontoon stabilizer float on streamlined strut
    const fStrut = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.48, 0.48), navyMat);
    fStrut.position.set(side * 5.05, wingY - 0.56, wingZ + 0.35);
    root.add(fStrut);

    const floatProfile = [
      new THREE.Vector2(0.01, -1.65),
      new THREE.Vector2(0.24, -1.2),
      new THREE.Vector2(0.28, 0.1),
      new THREE.Vector2(0.16, 1.25),
      new THREE.Vector2(0.01, 1.65),
    ];
    const floatGeo = new THREE.LatheGeometry(floatProfile, 12);
    floatGeo.rotateX(Math.PI / 2);
    const floatMesh = new THREE.Mesh(floatGeo, ivoryMat);
    floatMesh.position.set(side * 5.05, wingY - 1.32, wingZ + 0.35);
    floatMesh.castShadow = true;
    root.add(floatMesh);

    const floatStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.286, 0.286, 0.45, 12), vermilionMat);
    floatStripe.rotation.x = Math.PI / 2;
    floatStripe.position.set(side * 5.05, wingY - 1.32, wingZ - 0.1);
    root.add(floatStripe);

    // Articulated trailing ailerons & slotted flaps
    const ail = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.36), navyMat);
    ail.position.set(side * 5.6, wingY + 0.18, wingZ + 1.18);
    ail.rotation.y = side * -0.1;
    root.add(ail);
    ailerons.push({ mesh: ail, side });

    const flp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.09, 0.46), vermilionMat);
    flp.position.set(side * 1.9, wingY + 0.04, wingZ + 1.02);
    root.add(flp);
    flaps.push(flp);
  }

  // 3. TWIN STREAMLINED TURBOPROP ENGINE NACELLES + CHROME EXHAUST STACKS + 4-BLADE GOLDEN-TIP PROPS
  const propellers = [];
  const nacProfile = [
    new THREE.Vector2(0.01, -2.05),
    new THREE.Vector2(0.42, -1.85),
    new THREE.Vector2(0.56, -0.8),
    new THREE.Vector2(0.54, 0.55),
    new THREE.Vector2(0.32, 1.75),
    new THREE.Vector2(0.01, 2.2),
  ];
  const nacGeo = new THREE.LatheGeometry(nacProfile, 16);
  nacGeo.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    const nx = side * 2.75;
    const ny = wingY + 0.08;
    const nz = wingZ - 0.48;

    const nac = new THREE.Mesh(nacGeo, navyMat);
    nac.position.set(nx, ny, nz);
    nac.castShadow = true;
    root.add(nac);

    // Brushed titanium turbine intake lip & vermilion spinner accent band
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.566, 0.566, 0.42, 16), vermilionMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(nx, ny, nz - 0.72);
    root.add(band);

    // Twin sculpted chrome turbine exhaust stacks with faint glowing heat tips
    for (const exSide of [-1, 1]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.65, 8), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.rotation.z = exSide * 0.25;
      pipe.position.set(nx + exSide * 0.52, ny - 0.14, nz - 0.42);
      root.add(pipe);
    }

    const prop = buildPropellerUnit(propDiscMat, vermilionMat, darkMetalMat, 4, 1.52);
    prop.group.position.set(nx, ny, nz - 2.02);
    root.add(prop.group);
    propellers.push(prop);
  }

  // 4. SLEEK SWEPT T-TAIL EMPENNAGE (swept cleanly AFT at tailcone end so silhouette reads unmistakably forward!)
  const vFin = new THREE.Mesh(buildSweptFinGeometry(2.85, 2.35, 1.08, 1.25, 0.2), navyMat);
  vFin.position.set(0, 0.25, 4.45);
  vFin.castShadow = true;
  root.add(vFin);

  // Rescue vermilion tail cap stripe
  const finStripe = new THREE.Mesh(buildSweptFinGeometry(0.58, 1.32, 1.06, 0.26, 0.215), vermilionMat);
  finStripe.position.set(0, 2.52, 5.02);
  root.add(finStripe);

  const rudder = new THREE.Mesh(buildSweptFinGeometry(2.35, 0.56, 0.36, 0.34, 0.14), ivoryMat);
  rudder.position.set(0, 0.38, 5.58);
  root.add(rudder);

  // Tapered Swept Horizontal T-Tailplane perched cleanly atop the swept vertical fin
  const tRight = new THREE.Mesh(buildLoftedTaperedWing(2.7, 1.08, 0.58, 0.14, 0.1, 0.44, 0.02, 1), ivoryMat);
  tRight.position.set(0, 3.08, 5.38);
  tRight.castShadow = true;
  root.add(tRight);

  const tLeft = new THREE.Mesh(buildLoftedTaperedWing(2.7, 1.08, 0.58, 0.14, 0.1, 0.44, 0.02, -1), ivoryMat);
  tLeft.position.set(0, 3.08, 5.38);
  tLeft.castShadow = true;
  root.add(tLeft);

  const elevator = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.08, 0.32), vermilionMat);
  elevator.position.set(0, 3.08, 6.1);
  root.add(elevator);

  // 5. Retractable Tricycle Landing Gear
  const gearGroup = new THREE.Group();
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.58, 8), chromeMat);
    leg.position.set(side * 1.48, -1.05, -0.35);
    leg.rotation.z = side * 0.2;
    gearGroup.add(leg);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(side * 1.68, -1.84, -0.35);
    tire.castShadow = true;
    gearGroup.add(tire);
  }
  const noseLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 1.48, 8), chromeMat);
  noseLeg.position.set(0, -1.02, -3.95);
  gearGroup.add(noseLeg);
  const noseTire = new THREE.Mesh(wheelGeo, tireMat);
  noseTire.scale.setScalar(0.75);
  noseTire.position.set(0, -1.78, -3.95);
  gearGroup.add(noseTire);
  root.add(gearGroup);

  // 6. Crisp Pinpoint Aviation Navigation Light Halos (Port Red, Starboard Green, T-Tail Beacon — zero over-bloom!)
  const portLight = new THREE.Group();
  portLight.position.set(-(halfSpan + 0.12), wingY + 0.38, wingZ + 0.92);
  portLight.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2d })));
  portLight.add(makeNavHalo(0xff3b2d, 0.72));
  root.add(portLight);

  const stbdLight = new THREE.Group();
  stbdLight.position.set(halfSpan + 0.12, wingY + 0.38, wingZ + 0.92);
  stbdLight.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3cff8a })));
  stbdLight.add(makeNavHalo(0x3cff8a, 0.72));
  root.add(stbdLight);

  const tailBeacon = new THREE.Group();
  tailBeacon.position.set(0, 3.24, 5.45);
  tailBeacon.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5238 })));
  tailBeacon.add(makeNavHalo(0xff5238, 0.52));
  root.add(tailBeacon);

  const leftTipOffset = new THREE.Vector3(-halfSpan, wingY + 0.32, wingZ + 1.15);
  const rightTipOffset = new THREE.Vector3(halfSpan, wingY + 0.32, wingZ + 1.15);

  return {
    root,
    leftTipOffset,
    rightTipOffset,
    updateControlSurfaces(state) {
      for (const a of ailerons) {
        a.mesh.rotation.x = a.side * state.aileronCmd * 0.42;
      }
      const flapRad = state.flaps * 0.36;
      for (const f of flaps) {
        f.rotation.x = flapRad;
      }
      elevator.rotation.x = -state.elevatorCmd * 0.36;
      rudder.rotation.y = state.rudderCmd * 0.4;
      gearGroup.visible = state.gearDown;
    },
    updatePropellersAndLights(state, timeSec) {
      const spinFade = Math.min(1, state.rpm / 1200);
      propDiscMat.opacity = 0.25 + spinFade * 0.56;
      for (const p of propellers) {
        p.group.rotation.z = state.propAngle;
      }
      const pulse = (timeSec * 1.6) % 1 < 0.22;
      tailBeacon.scale.setScalar(pulse ? 1.25 : 0.78);
    },
  };
}

export function buildAircraftAssembly(airframe) {
  if (airframe.tailStyle === 't-tail-amphib') {
    return buildCormorantFlagship(airframe);
  }

  const root = new THREE.Group();
  const bodyTex = createAircraftTextures(airframe);

  const fuselageMat = new THREE.MeshStandardMaterial({ map: bodyTex, roughness: 0.4, metalness: 0.28 });
  const wingMat = new THREE.MeshStandardMaterial({ color: airframe.colors.fuselage, roughness: 0.44, metalness: 0.22 });
  const accentMat = new THREE.MeshStandardMaterial({ color: airframe.colors.accent, roughness: 0.4, metalness: 0.26 });
  const trimMat = new THREE.MeshStandardMaterial({ color: airframe.colors.trim, roughness: 0.38, metalness: 0.22 });
  const cowlMat = new THREE.MeshStandardMaterial({ color: airframe.colors.cowling, roughness: 0.34, metalness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x203a4e,
    emissive: 0xffa84c,
    emissiveIntensity: 0.16,
    roughness: 0.12,
    metalness: 0.78,
    transparent: true,
    opacity: 0.88,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.92 });
  const strutMat = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.4, metalness: 0.65 });
  const propDiscMat = new THREE.MeshBasicMaterial({
    map: createPropDiscTexture(),
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const fuseProfile = [
    new THREE.Vector2(0.01, -4.45),
    new THREE.Vector2(0.46, -4.35),
    new THREE.Vector2(0.68, -3.7),
    new THREE.Vector2(0.84, -2.5),
    new THREE.Vector2(0.88, -0.8),
    new THREE.Vector2(0.74, 0.9),
    new THREE.Vector2(0.44, airframe.tailStyle === 'twin-boom' ? 2.4 : 4.2),
    new THREE.Vector2(0.18, airframe.tailStyle === 'twin-boom' ? 2.85 : 5.0),
    new THREE.Vector2(0.01, airframe.tailStyle === 'twin-boom' ? 2.95 : 5.15),
  ];
  const fuseGeo = new THREE.LatheGeometry(fuseProfile, 18);
  fuseGeo.rotateX(Math.PI / 2);
  fuseGeo.scale(0.92, 1.04, 1.0);
  const fuseMesh = new THREE.Mesh(fuseGeo, fuselageMat);
  fuseMesh.castShadow = true;
  fuseMesh.receiveShadow = true;
  root.add(fuseMesh);

  const cowlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.25, 16), cowlMat);
  cowlMesh.rotation.x = Math.PI / 2;
  cowlMesh.position.set(0, 0.0, -3.82);
  cowlMesh.castShadow = true;
  root.add(cowlMesh);

  const canopyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), glassMat);
  canopyMesh.scale.set(0.94, 0.88, 2.25);
  canopyMesh.position.set(0, 0.56, -1.45);
  root.add(canopyMesh);

  const span = airframe.wingSpan;
  const wingY = 0.88;
  const mainWing = new THREE.Mesh(buildAirfoilWingGeometry(span, 1.92, 0.34), wingMat);
  mainWing.position.set(0, wingY, -1.12);
  mainWing.castShadow = true;
  root.add(mainWing);

  for (const side of [-1, 1]) {
    if (airframe.id === 'shearwater') {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.45, 6), strutMat);
      strut.position.set(side * 2.4, 0.24, -1.05);
      strut.rotation.z = side * -1.12;
      root.add(strut);
    }
  }

  const leftAileron = new THREE.Mesh(new THREE.BoxGeometry(span * 0.22, 0.11, 0.42), accentMat);
  leftAileron.position.set(-span * 0.36, wingY - 0.02, -0.02);
  root.add(leftAileron);
  const rightAileron = new THREE.Mesh(new THREE.BoxGeometry(span * 0.22, 0.11, 0.42), accentMat);
  rightAileron.position.set(span * 0.36, wingY - 0.02, -0.02);
  root.add(rightAileron);
  const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(span * 0.2, 0.11, 0.48), trimMat);
  leftFlap.position.set(-span * 0.16, wingY - 0.04, -0.02);
  root.add(leftFlap);
  const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(span * 0.2, 0.11, 0.48), trimMat);
  rightFlap.position.set(span * 0.16, wingY - 0.04, -0.02);
  root.add(rightFlap);

  const elevators = [];
  const rudders = [];
  if (airframe.tailStyle === 'twin-boom') {
    for (const side of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 6.2, 12), fuselageMat);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(side * 2.55, 0.44, 1.2);
      boom.castShadow = true;
      root.add(boom);
      const fin = new THREE.Mesh(buildSweptFinGeometry(2.15, 1.85, 0.65, 0.92, 0.12), accentMat);
      fin.position.set(side * 2.55, 0.36, 4.05);
      fin.rotation.z = side * -0.18;
      root.add(fin);
      const rud = new THREE.Mesh(buildSweptFinGeometry(1.75, 0.46, 0.32, 0.25, 0.09), trimMat);
      rud.position.set(side * 2.72, 0.46, 4.92);
      rud.rotation.z = side * -0.18;
      root.add(rud);
      rudders.push(rud);
    }
    const hStab = new THREE.Mesh(buildAirfoilWingGeometry(5.55, 1.04, 0.16), wingMat);
    hStab.position.set(0, 1.78, 4.25);
    root.add(hStab);
    const elev = new THREE.Mesh(buildAirfoilWingGeometry(4.75, 0.36, 0.1), accentMat);
    elev.position.set(0, 1.78, 4.86);
    root.add(elev);
    elevators.push(elev);
  } else {
    const hStab = new THREE.Mesh(buildAirfoilWingGeometry(4.5, 1.18, 0.2), wingMat);
    hStab.position.set(0, 0.44, 4.35);
    root.add(hStab);
    const elev = new THREE.Mesh(buildAirfoilWingGeometry(4.1, 0.42, 0.12), trimMat);
    elev.position.set(0, 0.44, 5.06);
    root.add(elev);
    elevators.push(elev);
    const vFin = new THREE.Mesh(buildSweptFinGeometry(2.25, 1.85, 0.82, 0.72, 0.16), accentMat);
    vFin.position.set(0, 0.35, 4.25);
    root.add(vFin);
    const rud = new THREE.Mesh(buildSweptFinGeometry(1.95, 0.58, 0.4, 0.2, 0.12), trimMat);
    rud.position.set(0, 0.45, 5.18);
    root.add(rud);
    rudders.push(rud);
  }

  const propellers = [];
  const spinnerMat = new THREE.MeshStandardMaterial({ color: airframe.colors.trim, roughness: 0.32, metalness: 0.5 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: 0.38, metalness: 0.65 });
  if (airframe.engines === 2) {
    for (const side of [-1, 1]) {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.35, 12), cowlMat);
      nac.rotation.x = Math.PI / 2;
      nac.position.set(side * 2.55, wingY - 0.25, -1.75);
      root.add(nac);
      const prop = buildPropellerUnit(propDiscMat, spinnerMat, bladeMat, 3, 1.38);
      prop.group.position.set(side * 2.55, wingY - 0.25, -2.96);
      root.add(prop.group);
      propellers.push(prop);
    }
  } else {
    const prop = buildPropellerUnit(propDiscMat, spinnerMat, bladeMat, 3, 1.38);
    prop.group.position.set(0, 0.02, -4.5);
    root.add(prop.group);
    propellers.push(prop);
  }

  const gearGroup = new THREE.Group();
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.65, 8), strutMat);
    leg.position.set(side * 1.38, -1.05, -1.05);
    leg.rotation.z = side * 0.22;
    gearGroup.add(leg);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.position.set(side * 1.62, -1.88, -1.05);
    gearGroup.add(tire);
  }
  const noseLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8), strutMat);
  noseLeg.position.set(0, -1.05, -3.25);
  gearGroup.add(noseLeg);
  const noseTire = new THREE.Mesh(wheelGeo, tireMat);
  noseTire.scale.setScalar(0.74);
  noseTire.position.set(0, -1.82, -3.25);
  gearGroup.add(noseTire);
  root.add(gearGroup);

  const portLight = new THREE.Group();
  portLight.position.set(-(span * 0.5 + 0.4), wingY + 0.2, -0.82);
  portLight.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2d })));
  portLight.add(makeNavHalo(0xff3b2d, 1.65));
  root.add(portLight);

  const stbdLight = new THREE.Group();
  stbdLight.position.set(span * 0.5 + 0.4, wingY + 0.2, -0.82);
  stbdLight.add(new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3cff8a })));
  stbdLight.add(makeNavHalo(0x3cff8a, 1.65));
  root.add(stbdLight);

  const leftTipOffset = new THREE.Vector3(-(span * 0.5 + 0.4), wingY + 0.12, -0.3);
  const rightTipOffset = new THREE.Vector3(span * 0.5 + 0.4, wingY + 0.12, -0.3);

  return {
    root,
    leftTipOffset,
    rightTipOffset,
    updateControlSurfaces(state) {
      leftAileron.rotation.x = state.aileronCmd * 0.42;
      rightAileron.rotation.x = -state.aileronCmd * 0.42;
      const flapRad = state.flaps * 0.34;
      leftFlap.rotation.x = flapRad;
      rightFlap.rotation.x = flapRad;
      for (const e of elevators) e.rotation.x = -state.elevatorCmd * 0.38;
      for (const r of rudders) r.rotation.y = state.rudderCmd * 0.42;
      gearGroup.visible = state.gearDown;
    },
    updatePropellersAndLights(state) {
      const spinFade = Math.min(1, state.rpm / 1200);
      propDiscMat.opacity = 0.22 + spinFade * 0.55;
      for (const p of propellers) p.group.rotation.z = state.propAngle;
    },
  };
}
