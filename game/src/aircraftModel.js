// Sculpted 3D aircraft assemblies for all 3 original Valvik Airmail airframes with procedural rivet textures & moving surfaces.
import * as THREE from 'three';

export function createAircraftTextures(airframe) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  const baseHex = '#' + airframe.colors.fuselage.toString(16).padStart(6, '0');
  const accentHex = '#' + airframe.colors.accent.toString(16).padStart(6, '0');
  const trimHex = '#' + airframe.colors.trim.toString(16).padStart(6, '0');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed aluminum grain & panel seams
  ctx.strokeStyle = 'rgba(28, 36, 44, 0.18)';
  ctx.lineWidth = 2;
  for (let y = 32; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 48; x < 512; x += 96) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Rivet dots along seams
  ctx.fillStyle = 'rgba(25, 32, 38, 0.25)';
  for (let y = 36; y < 512; y += 64) {
    for (let x = 8; x < 512; x += 18) {
      ctx.fillRect(x, y, 2, 2);
      ctx.fillRect(x, y - 8, 2, 2);
    }
  }

  // Classic Nordic aviation livery stripes
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 212, 512, 68);
  ctx.fillStyle = trimHex;
  ctx.fillRect(0, 286, 512, 18);
  ctx.fillRect(0, 198, 512, 10);

  // Registration stencil
  ctx.fillStyle = '#f5f0e6';
  ctx.font = 'bold 34px monospace';
  ctx.fillText(airframe.registration, 28, 258);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createPropDiscTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const cx = 128;
  const cy = 128;

  const grd = ctx.createRadialGradient(cx, cy, 12, cx, cy, 124);
  grd.addColorStop(0, 'rgba(30, 32, 36, 0.0)');
  grd.addColorStop(0.28, 'rgba(35, 38, 42, 0.22)');
  grd.addColorStop(0.84, 'rgba(40, 44, 48, 0.14)');
  grd.addColorStop(0.92, 'rgba(242, 186, 84, 0.58)'); // brass-yellow prop tip ring
  grd.addColorStop(0.97, 'rgba(242, 186, 84, 0.35)');
  grd.addColorStop(1, 'rgba(242, 186, 84, 0.0)');
  ctx.fillStyle = grd;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // Motion-blurred blade arcs
  for (let b = 0; b < 3; b++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((b * Math.PI * 2) / 3);
    ctx.fillStyle = 'rgba(24, 28, 32, 0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 118, -0.22, 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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
  grd.addColorStop(0.28, `rgba(${r},${g},${b},0.92)`);
  grd.addColorStop(0.65, `rgba(${r},${g},${b},0.28)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0.0)`);
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildAirfoilWingGeometry(span, chord, thickness) {
  // Authentic cambered Clark-Y style airfoil cross-section extruded along span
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
  // Rotate so span runs along X (-span/2..+span/2) and leading edge faces -Z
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
  geo.rotateY(Math.PI / 2);
  return geo;
}

function buildPropellerUnit(propDiscMat, spinnerMat, bladeMat) {
  const group = new THREE.Group();
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 12), spinnerMat);
  spinner.rotation.x = -Math.PI / 2;
  spinner.position.z = -0.34;
  group.add(spinner);

  const bladeGeo = new THREE.BoxGeometry(0.14, 1.32, 0.04);
  const tipGeo = new THREE.BoxGeometry(0.145, 0.16, 0.045);
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xf0b849, roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const bWrap = new THREE.Group();
    bWrap.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.68;
    blade.rotation.y = 0.22;
    bWrap.add(blade);
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.y = 1.26;
    tip.rotation.y = 0.22;
    bWrap.add(tip);
    group.add(bWrap);
  }

  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.38, 28), propDiscMat);
  disc.position.z = -0.04;
  group.add(disc);
  return { group, disc };
}

export function buildAircraftAssembly(airframe) {
  const root = new THREE.Group();
  const bodyTex = createAircraftTextures(airframe);

  const fuselageMat = new THREE.MeshStandardMaterial({
    map: bodyTex,
    roughness: 0.42,
    metalness: 0.28,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: airframe.colors.fuselage,
    roughness: 0.46,
    metalness: 0.22,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: airframe.colors.accent,
    roughness: 0.42,
    metalness: 0.26,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: airframe.colors.trim,
    roughness: 0.4,
    metalness: 0.2,
  });
  const cowlMat = new THREE.MeshStandardMaterial({
    color: airframe.colors.cowling,
    roughness: 0.36,
    metalness: 0.62,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2a4557,
    emissive: 0xffa84c,
    emissiveIntensity: 0.18, // warm lit cockpit glow visible from chase cam
    roughness: 0.14,
    metalness: 0.72,
    transparent: true,
    opacity: 0.88,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1e22, roughness: 0.92 });
  const strutMat = new THREE.MeshStandardMaterial({ color: 0x5c6670, roughness: 0.4, metalness: 0.65 });
  const propDiscMat = new THREE.MeshBasicMaterial({
    map: createPropDiscTexture(),
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Sculpted Streamlined Fuselage (Lathe profile for authentic built airframe silhouette)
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

  // Dark metallic engine cowling ring & exhaust stacks
  const cowlMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.25, 16), cowlMat);
  cowlMesh.rotation.x = Math.PI / 2;
  cowlMesh.position.set(0, 0.0, -3.82);
  cowlMesh.castShadow = true;
  root.add(cowlMesh);

  for (const side of [-1, 1]) {
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 8), cowlMat);
    exhaust.rotation.x = Math.PI / 2 + 0.12;
    exhaust.position.set(side * 0.66, -0.26, -3.15);
    root.add(exhaust);
  }

  // Streamlined Teardrop Greenhouse Canopy with metallic frame ribs
  const canopyGeo = new THREE.SphereGeometry(0.76, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const canopyMesh = new THREE.Mesh(canopyGeo, glassMat);
  canopyMesh.scale.set(0.94, 0.88, 2.25);
  canopyMesh.position.set(0, 0.56, -1.45);
  root.add(canopyMesh);

  for (const ribZ of [-2.2, -1.35, -0.5]) {
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 6, 16, Math.PI), cowlMat);
    rib.position.set(0, 0.56, ribZ);
    rib.scale.set(1.02, 0.94, 1);
    root.add(rib);
  }

  // Dorsal spine fairing behind canopy
  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 2.8), accentMat);
  dorsal.position.set(0, 0.62, 1.05);
  root.add(dorsal);

  // 2. Sculpted Cambered Airfoil Main Wing + Upward Blended Winglets + Articulated Ailerons & Flaps
  const span = airframe.wingSpan;
  const wingY = airframe.id === 'petrel' ? -0.15 : 0.88;

  const mainWing = new THREE.Mesh(buildAirfoilWingGeometry(span, 1.92, 0.34), wingMat);
  mainWing.position.set(0, wingY, -1.12);
  mainWing.castShadow = true;
  mainWing.receiveShadow = true;
  root.add(mainWing);

  // Leading-edge livery accent stripe & sculpted swept winglets
  const wingStripe = new THREE.Mesh(buildAirfoilWingGeometry(span * 0.94, 0.42, 0.35), accentMat);
  wingStripe.position.set(0, wingY + 0.01, -1.78);
  root.add(wingStripe);

  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(buildAirfoilWingGeometry(0.95, 1.56, 0.28), trimMat);
    tip.position.set(side * (span * 0.5 + 0.42), wingY + 0.12, -1.04);
    tip.rotation.z = side * 0.24;
    tip.castShadow = true;
    root.add(tip);

    // Swept vertical winglet fin
    const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 1.15), accentMat);
    winglet.position.set(side * (span * 0.5 + 0.88), wingY + 0.48, -0.96);
    winglet.rotation.z = side * -0.22;
    winglet.rotation.x = 0.28;
    root.add(winglet);

    // Streamlined wingtip fuel fairing
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.65, 6, 10), accentMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * (span * 0.5 + 0.86), wingY + 0.16, -1.06);
    root.add(pod);

    // High-wing bush struts on Shearwater
    if (airframe.id === 'shearwater') {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.45, 6), strutMat);
      strut.position.set(side * 2.4, 0.24, -1.05);
      strut.rotation.z = side * -1.12;
      root.add(strut);
    }
  }

  // Articulated Control Surfaces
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

  // 3. Empennage (Conventional / Twin-Boom / V-Tail)
  const elevators = [];
  const rudders = [];

  if (airframe.tailStyle === 'twin-boom') {
    const boomProfile = [
      new THREE.Vector2(0.01, -3.1),
      new THREE.Vector2(0.36, -2.8),
      new THREE.Vector2(0.46, -1.4),
      new THREE.Vector2(0.38, 0.6),
      new THREE.Vector2(0.24, 2.8),
      new THREE.Vector2(0.12, 3.65),
      new THREE.Vector2(0.01, 3.85),
    ];
    const boomGeo = new THREE.LatheGeometry(boomProfile, 16);
    boomGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1]) {
      const boom = new THREE.Mesh(boomGeo, fuselageMat);
      boom.position.set(side * 2.55, 0.44, 1.2);
      boom.castShadow = true;
      root.add(boom);

      // Sleek canted outward swept twin tail fins (aerodynamic silhouette, never boxy!)
      const fin = new THREE.Mesh(buildSweptFinGeometry(2.15, 1.85, 0.65, 0.92, 0.12), accentMat);
      fin.position.set(side * 2.55, 0.36, 4.05);
      fin.rotation.z = side * -0.18;
      fin.castShadow = true;
      root.add(fin);

      const rud = new THREE.Mesh(buildSweptFinGeometry(1.75, 0.46, 0.32, 0.25, 0.09), trimMat);
      rud.position.set(side * 2.72, 0.46, 4.92);
      rud.rotation.z = side * -0.18;
      root.add(rud);
      rudders.push(rud);
    }
    const hStab = new THREE.Mesh(buildAirfoilWingGeometry(5.55, 1.04, 0.16), wingMat);
    hStab.position.set(0, 1.78, 4.25);
    hStab.castShadow = true;
    root.add(hStab);

    const elev = new THREE.Mesh(buildAirfoilWingGeometry(4.75, 0.36, 0.1), accentMat);
    elev.position.set(0, 1.78, 4.86);
    root.add(elev);
    elevators.push(elev);
  } else if (airframe.tailStyle === 'v-tail') {
    for (const side of [-1, 1]) {
      const vFin = new THREE.Mesh(buildSweptFinGeometry(2.45, 1.45, 0.72, 0.55, 0.14), accentMat);
      vFin.position.set(side * 0.25, 0.25, 4.15);
      vFin.rotation.z = side * -0.68;
      vFin.castShadow = true;
      root.add(vFin);

      const rudElev = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.9, 0.38), trimMat);
      rudElev.position.set(side * 1.05, 1.05, 4.92);
      rudElev.rotation.z = side * -0.68;
      root.add(rudElev);
      elevators.push(rudElev);
      rudders.push(rudElev);
    }
  } else {
    // Sculpted swept airfoil tailplane & curved dorsal vertical stabilizer
    const hStab = new THREE.Mesh(buildAirfoilWingGeometry(4.5, 1.18, 0.2), wingMat);
    hStab.position.set(0, 0.44, 4.35);
    hStab.castShadow = true;
    root.add(hStab);

    const elev = new THREE.Mesh(buildAirfoilWingGeometry(4.1, 0.42, 0.12), trimMat);
    elev.position.set(0, 0.44, 5.06);
    root.add(elev);
    elevators.push(elev);

    const vFin = new THREE.Mesh(buildSweptFinGeometry(2.25, 1.85, 0.82, 0.72, 0.16), accentMat);
    vFin.position.set(0, 0.35, 4.25);
    vFin.castShadow = true;
    root.add(vFin);

    const rud = new THREE.Mesh(buildSweptFinGeometry(1.95, 0.58, 0.4, 0.2, 0.12), trimMat);
    rud.position.set(0, 0.45, 5.18);
    root.add(rud);
    rudders.push(rud);
  }

  // 4. Propellers & Engine Nacelles
  const propellers = [];
  const spinnerMat = new THREE.MeshStandardMaterial({ color: airframe.colors.trim, roughness: 0.32, metalness: 0.5 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x20252b, roughness: 0.38, metalness: 0.65 });

  if (airframe.engines === 2) {
    for (const side of [-1, 1]) {
      const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.35, 12), cowlMat);
      nac.rotation.x = Math.PI / 2;
      nac.position.set(side * 2.55, wingY - 0.25, -1.75);
      nac.castShadow = true;
      root.add(nac);

      const prop = buildPropellerUnit(propDiscMat, spinnerMat, bladeMat);
      prop.group.position.set(side * 2.55, wingY - 0.25, -2.96);
      root.add(prop.group);
      propellers.push(prop);
    }
  } else {
    const prop = buildPropellerUnit(propDiscMat, spinnerMat, bladeMat);
    prop.group.position.set(0, 0.02, -4.5);
    root.add(prop.group);
    propellers.push(prop);
  }

  // 5. Retractable Landing Gear with Oleo Struts & Rubber Tires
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
    tire.castShadow = true;
    gearGroup.add(tire);
  }
  // Nose / tail wheel
  const noseLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8), strutMat);
  noseLeg.position.set(0, -1.05, -3.25);
  gearGroup.add(noseLeg);
  const noseTire = new THREE.Mesh(wheelGeo, tireMat);
  noseTire.scale.setScalar(0.74);
  noseTire.position.set(0, -1.82, -3.25);
  gearGroup.add(noseTire);
  root.add(gearGroup);

  // 6. Glowing Navigation Lights with Additive Lens Halos (Port Red, Starboard Green, Tail White Strobe)
  const makeNavHalo = (hex, scale) => {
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
  };

  const portLight = new THREE.Group();
  portLight.position.set(-(span * 0.5 + 1.05), wingY + 0.32, -0.82);
  portLight.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2d })));
  portLight.add(makeNavHalo(0xff3b2d, 1.95));
  root.add(portLight);

  const stbdLight = new THREE.Group();
  stbdLight.position.set(span * 0.5 + 1.05, wingY + 0.32, -0.82);
  stbdLight.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3cff8a })));
  stbdLight.add(makeNavHalo(0x3cff8a, 1.95));
  root.add(stbdLight);

  // Crisp subtle red anti-collision beacon on left boom / tail fin
  const tailStrobe = new THREE.Group();
  tailStrobe.position.set(airframe.tailStyle === 'twin-boom' ? -2.55 : 0, airframe.tailStyle === 'twin-boom' ? 2.75 : 2.66, 4.45);
  tailStrobe.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff5a42 })));
  tailStrobe.add(makeNavHalo(0xff5a42, 0.95));
  root.add(tailStrobe);

  // Crisp leading-edge warm landing headlamp lens (no hazy cone artifact from chase cam)
  const landingLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xfff2c2 })
  );
  landingLamp.position.set(-1.95, wingY - 0.04, -2.04);
  root.add(landingLamp);

  const landingBeam = new THREE.Mesh(
    new THREE.ConeGeometry(0.75, 8.5, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff0c4,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  landingBeam.rotation.x = -Math.PI / 2 - 0.1;
  landingBeam.position.set(-1.95, wingY - 0.14, -6.2);
  root.add(landingBeam);

  // Wingtip reference positions for vortex particle emission
  const leftTipOffset = new THREE.Vector3(-(span * 0.5 + 0.72), wingY + 0.12, -0.3);
  const rightTipOffset = new THREE.Vector3(span * 0.5 + 0.72, wingY + 0.12, -0.3);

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

      // Smooth gear deployment scale/hide
      gearGroup.visible = state.gearDown;
      landingBeam.visible = state.gearDown && state.aglFt < 120;
    },
    updatePropellersAndLights(state, timeSec) {
      const spinFade = Math.min(1, state.rpm / 1200);
      propDiscMat.opacity = 0.22 + spinFade * 0.55;
      for (const p of propellers) {
        p.group.rotation.z = state.propAngle;
      }
      const strobeOn = (timeSec * 1.8) % 1 < 0.14;
      tailStrobe.scale.setScalar(strobeOn ? 1.55 : 0.75);
    },
  };
}
