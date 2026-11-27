// Full 3D sculpted cockpit interior with backlit analog 6-pack gauges, live ILS/Terrain MFD, moving levers, and HUD combiner.
import * as THREE from 'three';
import { RUNWAYS } from './terrainWorld.js';
import { computeMasterWarnings } from './systems.js';

export function buildCockpitInterior(scene) {
  const root = new THREE.Group();
  root.visible = false;

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x2a313a, roughness: 0.78, metalness: 0.14 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x354352, roughness: 0.42, metalness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8d4df, roughness: 0.22, metalness: 0.88 });
  const redHandleMat = new THREE.MeshStandardMaterial({ color: 0xc93b2b, roughness: 0.4, metalness: 0.2 });
  const amberKnobMat = new THREE.MeshStandardMaterial({
    color: 0xf4b657,
    emissive: 0xd98a2b,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  // 1. Slim Contoured Aviation Coaming / Arched Padded Leather Glare Shield (never clips top placard!)
  const coamShape = new THREE.Shape();
  coamShape.moveTo(-1.32, -0.04);
  coamShape.lineTo(-1.12, 0.03);
  coamShape.quadraticCurveTo(0, 0.1, 1.12, 0.03);
  coamShape.lineTo(1.32, -0.04);
  coamShape.lineTo(1.26, -0.1);
  coamShape.quadraticCurveTo(0, 0.01, -1.26, -0.1);
  coamShape.closePath();
  const glareGeo = new THREE.ExtrudeGeometry(coamShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  glareGeo.translate(0, 0, -0.18);
  const glareShield = new THREE.Mesh(glareGeo, leatherMat);
  glareShield.position.set(0, -0.02, -1.24);
  root.add(glareShield);

  // Subtle brushed aluminum trim beading along coaming lip
  const trimBead = new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.016, 0.022), chromeMat);
  trimBead.position.set(0, -0.06, -1.04);
  root.add(trimBead);

  const mainDashBody = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.98, 0.34), frameMat);
  mainDashBody.position.set(0, -0.56, -1.36);
  mainDashBody.rotation.x = -0.1;
  root.add(mainDashBody);

  // Sculpted side console cheek panels & throttle quadrant bezel
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.84, 0.45), leatherMat);
    cheek.position.set(side * 1.16, -0.54, -1.06);
    cheek.rotation.y = side * -0.28;
    root.add(cheek);
  }

  // Subtle cobalt & vermilion maritime nose cowl + twin outboard nacelle glimpses for spatial cockpit grounding
  const noseDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.78, 1.95, 16, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
    new THREE.MeshStandardMaterial({ color: 0x1a4266, roughness: 0.34, metalness: 0.34 })
  );
  noseDeck.rotation.x = Math.PI / 2;
  noseDeck.rotation.z = Math.PI;
  noseDeck.scale.set(1.18, 1.0, 0.42);
  noseDeck.position.set(0, -0.22, -2.26);
  root.add(noseDeck);
  const noseStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.03, 1.65),
    new THREE.MeshStandardMaterial({ color: 0xe35424, roughness: 0.34 })
  );
  noseStripe.position.set(0, 0.06, -2.22);
  root.add(noseStripe);

  // Illuminated toggle switch LEDs on right console pod for flown-in tactile realism
  for (let s = 0; s < 4; s++) {
    const led = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.018, 0.032),
      new THREE.MeshBasicMaterial({ color: s < 2 ? 0x4ee09c : 0xffb324 })
    );
    led.position.set(1.06 + (s % 2) * 0.08, -0.52, -0.82 - Math.floor(s / 2) * 0.09);
    root.add(led);
  }

  // 2. Slim Wide-View Riveted Canopy Arch & Side Mullions (pushed wide so cockpit SPD/ALT tapes never clip!)
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 1.54, 0.075), frameMat);
    pillar.position.set(side * 1.38, 0.64, -1.14);
    pillar.rotation.z = side * 0.14;
    pillar.rotation.x = 0.22;
    root.add(pillar);

    const sideSill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 1.55), leatherMat);
    sideSill.position.set(side * 1.24, -0.1, -0.68);
    root.add(sideSill);
  }
  const topBow = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.075, 0.11), frameMat);
  topBow.position.set(0, 1.24, -0.96);
  root.add(topBow);

  // Illuminated physical glareshield master-caution LED strip mounted along coaming lip (zero center post blocking HUD!)
  const glLeds = [
    { x: -0.26, col: 0x45e09b },
    { x: -0.14, col: 0xf2b45a },
    { x: 0.14, col: 0x5dc2f2 },
    { x: 0.26, col: 0x45e09b },
  ];
  for (const l of glLeds) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.04), frameMat);
    pod.position.set(l.x, 0.032, -1.08);
    root.add(pod);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.016), new THREE.MeshBasicMaterial({ color: l.col }));
    glow.position.set(l.x, 0.032, -1.058);
    root.add(glow);
  }

  // 3. High-Res Dynamic Analog 6-Pack + Engine + ILS MFD Panel Canvas (1024x448)
  const panelCanvas = document.createElement('canvas');
  panelCanvas.width = 1024;
  panelCanvas.height = 448;
  const panelCtx = panelCanvas.getContext('2d');
  const panelTex = new THREE.CanvasTexture(panelCanvas);
  panelTex.colorSpace = THREE.SRGBColorSpace;
  panelTex.anisotropy = 8;

  const panelPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 0.85),
    new THREE.MeshStandardMaterial({
      map: panelTex,
      emissiveMap: panelTex,
      emissive: 0xfff6e5,
      emissiveIntensity: 1.08,
      roughness: 0.38,
      metalness: 0.25,
    })
  );
  panelPlane.position.set(0, -0.57, -1.16);
  panelPlane.rotation.x = -0.16;
  root.add(panelPlane);

  // Physical 3D sculpted metallic bezel rings + curved reflective glass lenses over all 6 analog dials
  const bezelGroup = new THREE.Group();
  bezelGroup.position.copy(panelPlane.position);
  bezelGroup.rotation.copy(panelPlane.rotation);
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x526170, roughness: 0.28, metalness: 0.84 });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0xd8ecff,
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.14,
  });
  for (const gx of [-0.758, -0.42, -0.084]) {
    for (const gy of [0.114, -0.228]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 12, 32), bezelMat);
      ring.position.set(gx, gy, 0.016);
      bezelGroup.add(ring);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.136, 24), lensMat);
      lens.position.set(gx, gy, 0.018);
      bezelGroup.add(lens);
    }
  }
  root.add(bezelGroup);

  // 4. Translucent Collimated HUD Reflector Glass above Glareshield
  const combinerCanvas = document.createElement('canvas');
  combinerCanvas.width = 512;
  combinerCanvas.height = 384;
  const combinerCtx = combinerCanvas.getContext('2d');
  const combinerTex = new THREE.CanvasTexture(combinerCanvas);
  combinerTex.colorSpace = THREE.SRGBColorSpace;

  const combinerGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.88, 0.56),
    new THREE.MeshBasicMaterial({
      map: combinerTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    })
  );
  combinerGlass.position.set(0, 0.28, -1.18);
  root.add(combinerGlass);

  // Combiner mounting brackets
  for (const side of [-1, 1]) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.5, 0.036), frameMat);
    bracket.position.set(side * 0.44, 0.24, -1.2);
    bracket.rotation.z = side * 0.08;
    root.add(bracket);
  }

  // 5. Animated Physical Control Yoke (positioned so top leather horns peek authentically into cockpit frame!)
  const yokePivot = new THREE.Group();
  yokePivot.position.set(-0.34, -0.84, -0.78);
  const yokeColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.42, 10), chromeMat);
  yokeColumn.rotation.x = Math.PI / 2;
  yokePivot.add(yokeColumn);
  const yokeHub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 16), frameMat);
  yokeHub.rotation.x = Math.PI / 2;
  yokeHub.position.set(0, 0.03, 0.18);
  yokePivot.add(yokeHub);
  const yokeBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.056, 0.056), leatherMat);
  yokeBar.position.set(0, 0.03, 0.17);
  yokePivot.add(yokeBar);
  for (const side of [-1, 1]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.26, 10), leatherMat);
    grip.position.set(side * 0.21, 0.15, 0.17);
    grip.rotation.z = side * -0.12;
    yokePivot.add(grip);
  }
  root.add(yokePivot);

  // Left 3-Lever Throttle / Prop / Mixture Quadrant (authentic bush aircraft controls)
  const quadBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.5), frameMat);
  quadBase.position.set(-1.1, -0.64, -0.92);
  root.add(quadBase);

  const throttlePivot = new THREE.Group();
  throttlePivot.position.set(-1.12, -0.54, -0.9);
  const thrStem = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.32, 8), chromeMat);
  thrStem.position.y = 0.15;
  throttlePivot.add(thrStem);
  const thrKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.1, 10), amberKnobMat);
  thrKnob.rotation.z = Math.PI / 2;
  thrKnob.position.y = 0.31;
  throttlePivot.add(thrKnob);
  root.add(throttlePivot);

  // Secondary Prop Pitch (blue) & Mixture (red) levers beside Throttle
  const propMat = new THREE.MeshStandardMaterial({ color: 0x3b86c9, roughness: 0.35 });
  const propStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.27, 8), chromeMat);
  propStem.position.set(-1.02, -0.42, -0.92);
  propStem.rotation.x = -0.18;
  root.add(propStem);
  const propKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), propMat);
  propKnob.position.set(-1.02, -0.29, -0.95);
  root.add(propKnob);

  const mixStem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.25, 8), chromeMat);
  mixStem.position.set(-0.96, -0.43, -0.94);
  mixStem.rotation.x = -0.26;
  root.add(mixStem);
  const mixKnob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), redHandleMat);
  mixKnob.position.set(-0.96, -0.31, -0.98);
  root.add(mixKnob);

  // Right Switch & Flap Lever Console
  const rightPod = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.5), frameMat);
  rightPod.position.set(1.12, -0.64, -0.92);
  root.add(rightPod);

  const gearSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.12, 0.046), redHandleMat);
  gearSwitch.position.set(1.06, -0.5, -0.95);
  root.add(gearSwitch);

  // Warm studio-lit cockpit instrument floodlights so beveled dials, coaming & levers read crisply
  const cockpitLight = new THREE.PointLight(0xffdfb0, 2.3, 4.2);
  cockpitLight.position.set(0, 0.12, -0.45);
  root.add(cockpitLight);
  const cockpitFill = new THREE.PointLight(0x8ec2eb, 1.0, 3.8);
  cockpitFill.position.set(-0.6, -0.15, -0.52);
  root.add(cockpitFill);

  scene.add(root);

  let frameCounter = 0;

  return {
    root,
    updateCockpitRig(state, missionRuntime, active, timeSec) {
      root.visible = active;
      if (!active) return;

      // Sync cockpit world transform with aircraft orientation
      root.position.copy(state.position);
      const euler = new THREE.Euler(state.pitch, -state.yaw, -state.roll, 'YXZ');
      root.quaternion.setFromEuler(euler);

      // Animate physical yoke & throttle lever
      yokePivot.rotation.z = -state.aileronCmd * 0.55;
      yokePivot.position.z = -0.95 + state.elevatorCmd * 0.07;
      throttlePivot.rotation.x = 0.45 - state.throttle * 0.95;
      gearSwitch.rotation.x = state.gearDown ? -0.4 : 0.4;

      // Render high-res backlit gauges + combiner HUD
      frameCounter++;
      if (frameCounter % 1 === 0) {
        renderAnalogPanelCanvas(panelCtx, state, missionRuntime, timeSec);
        panelTex.needsUpdate = true;
        renderCombinerHudCanvas(combinerCtx, state, missionRuntime);
        combinerTex.needsUpdate = true;
      }
    },
  };
}

function drawAnalogBezel(ctx, cx, cy, r, label) {
  // Brushed dark alloy outer housing
  const outer = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.1, cx, cy, r + 10);
  outer.addColorStop(0, '#444e59');
  outer.addColorStop(0.7, '#222930');
  outer.addColorStop(1, '#101419');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
  ctx.fill();

  // Four corner brass screw heads
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    ctx.fillStyle = '#6f6552';
    ctx.beginPath();
    ctx.arc(cx + sx * (r * 0.88), cy + sy * (r * 0.88), 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm backlit dial face
  const face = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#1c242c');
  face.addColorStop(0.85, '#11171d');
  face.addColorStop(1, '#0b0f14');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(242, 180, 90, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (label) {
    ctx.fillStyle = '#c5b79d';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - r * 0.42);
  }
}

function drawNeedle(ctx, cx, cy, angle, length, color = '#f6efe2', width = 3.2) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-length * 0.2, 0);
  ctx.lineTo(length, 0);
  ctx.stroke();
  ctx.fillStyle = '#333b44';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function renderAnalogPanelCanvas(ctx, state, missionRuntime) {
  const W = 1024;
  const H = 448;

  // Brushed gunmetal-blue aviation instrument plate with subtle metallic sheen & riveted border
  const plateGrd = ctx.createLinearGradient(0, 0, 0, H);
  plateGrd.addColorStop(0, '#2a3948');
  plateGrd.addColorStop(0.5, '#1f2b38');
  plateGrd.addColorStop(1, '#17212b');
  ctx.fillStyle = plateGrd;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#506478';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  // Top Annunciator & Placard Strip
  ctx.fillStyle = '#0e141b';
  ctx.fillRect(18, 16, W - 36, 42);
  ctx.fillStyle = '#c6b595';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${state.airframe.code} // INSTRUMENT FLIGHT PANEL`, 28, 34);
  ctx.fillStyle = '#7e93a6';
  ctx.font = '11px monospace';
  ctx.fillText(`VS ${state.airframe.stallKt} KT · VFE ${state.airframe.vfeKt} KT · VNE ${state.airframe.vneKt} KT`, 28, 50);

  const warnings = computeMasterWarnings(state);
  const annItems = [
    { label: 'GEAR DOWN', on: state.gearDown, col: '#45e09b' },
    { label: `FLAPS ${state.flaps * 15}°`, on: state.flaps > 0, col: '#f2b45a' },
    { label: 'STALL', on: state.stallWarning, col: '#ff4f3d' },
    { label: 'LOW FUEL', on: state.fuelPct < 24, col: '#ff9436' },
    { label: 'HIGH CHT', on: state.chtPct > 84, col: '#ff5c38' },
  ];
  annItems.forEach((a, idx) => {
    const ax = 430 + idx * 112;
    ctx.fillStyle = a.on ? a.col : '#1b242d';
    ctx.fillRect(ax, 23, 102, 28);
    ctx.strokeStyle = a.on ? '#fff3d6' : '#313d49';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ax, 23, 102, 28);
    ctx.fillStyle = a.on ? '#10161c' : '#536270';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(a.label, ax + 51, 41);
  });

  // --- SIX-PACK FLIGHT INSTRUMENTS (2 rows x 3 cols on left 620px) ---
  const r = 74;
  const colX = [112, 290, 468];
  const rowY = [164, 344];

  // 1. AIRSPEED INDICATOR (top-left)
  {
    const cx = colX[0], cy = rowY[0];
    drawAnalogBezel(ctx, cx, cy, r, 'AIRSPEED KT');
    // Color speed arcs (white flap, green normal, yellow caution, red Vne)
    const speedToAng = (kt) => -Math.PI * 0.5 + (Math.min(200, Math.max(0, kt)) / 200) * Math.PI * 1.82;
    const drawArc = (k0, k1, col, w) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 9, speedToAng(k0), speedToAng(k1));
      ctx.stroke();
    };
    drawArc(38, state.airframe.vfeKt, '#d8e3ec', 5);
    drawArc(state.airframe.stallKt, state.airframe.vneKt * 0.85, '#46c289', 7);
    drawArc(state.airframe.vneKt * 0.85, state.airframe.vneKt, '#f2b45a', 7);
    drawArc(state.airframe.vneKt, 198, '#e84c3d', 8);

    ctx.fillStyle = '#efe5cf';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    for (let k = 20; k <= 180; k += 20) {
      const a = speedToAng(k);
      ctx.strokeStyle = '#e5dcc8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 15), cy + Math.sin(a) * (r - 15));
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.stroke();
      ctx.fillText(String(k), cx + Math.cos(a) * (r - 27), cy + Math.sin(a) * (r - 27) + 4);
    }
    ctx.fillStyle = '#0a0e13';
    ctx.fillRect(cx - 26, cy + 20, 52, 20);
    ctx.fillStyle = '#ffd180';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(String(Math.round(state.airspeedKt)), cx, cy + 35);
    drawNeedle(ctx, cx, cy, speedToAng(state.airspeedKt), r - 14, '#fff4dc', 3.4);
  }

  // 2. ATTITUDE INDICATOR / ARTIFICIAL HORIZON (top-center)
  {
    const cx = colX[1], cy = rowY[0];
    drawAnalogBezel(ctx, cx, cy, r, '');
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate(-state.roll);
    const pitchPx = state.pitch * 95;
    // Sky & Earth hemispheres
    const skyGrd = ctx.createLinearGradient(0, -r, 0, pitchPx);
    skyGrd.addColorStop(0, '#1e5d94');
    skyGrd.addColorStop(1, '#589ad0');
    ctx.fillStyle = skyGrd;
    ctx.fillRect(-r * 1.5, -r * 1.8, r * 3, r * 1.8 + pitchPx);

    const earthGrd = ctx.createLinearGradient(0, pitchPx, 0, r * 1.6);
    earthGrd.addColorStop(0, '#9e6233');
    earthGrd.addColorStop(1, '#4a2c17');
    ctx.fillStyle = earthGrd;
    ctx.fillRect(-r * 1.5, pitchPx, r * 3, r * 2);

    ctx.strokeStyle = '#fff5df';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r, pitchPx);
    ctx.lineTo(r, pitchPx);
    ctx.stroke();

    // Pitch ladder marks
    ctx.lineWidth = 1.5;
    for (const deg of [-20, -10, 10, 20]) {
      const py = pitchPx - (deg * Math.PI / 180) * 95;
      const w = Math.abs(deg) === 20 ? 22 : 14;
      ctx.beginPath();
      ctx.moveTo(-w, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }
    ctx.restore();

    // Fixed orange aircraft reference bars
    ctx.strokeStyle = '#ff9c33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy);
    ctx.lineTo(cx - 10, cy);
    ctx.lineTo(cx - 10, cy + 7);
    ctx.moveTo(cx + 34, cy);
    ctx.lineTo(cx + 10, cy);
    ctx.lineTo(cx + 10, cy + 7);
    ctx.stroke();
    ctx.fillStyle = '#ff9c33';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. ALTIMETER (top-right)
  {
    const cx = colX[2], cy = rowY[0];
    drawAnalogBezel(ctx, cx, cy, r, 'ALT FT');
    ctx.fillStyle = '#efe5cf';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    for (let n = 0; n < 10; n++) {
      const a = -Math.PI / 2 + (n / 10) * Math.PI * 2;
      ctx.strokeStyle = '#e5dcc8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.stroke();
      ctx.fillText(String(n), cx + Math.cos(a) * (r - 25), cy + Math.sin(a) * (r - 25) + 5);
    }
    // Kollsman window + digital readout
    ctx.fillStyle = '#090d12';
    ctx.fillRect(cx - 30, cy + 16, 60, 21);
    ctx.fillStyle = '#ffd180';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(String(Math.round(state.altitudeFt)), cx, cy + 31);

    const a1000 = -Math.PI / 2 + ((state.altitudeFt / 10000) % 1) * Math.PI * 2;
    const a100 = -Math.PI / 2 + ((state.altitudeFt / 1000) % 1) * Math.PI * 2;
    drawNeedle(ctx, cx, cy, a1000, r * 0.52, '#f2b45a', 5.2);
    drawNeedle(ctx, cx, cy, a100, r - 14, '#ffffff', 3.0);
  }

  // 4. VERTICAL SPEED INDICATOR (bottom-left)
  {
    const cx = colX[0], cy = rowY[1];
    drawAnalogBezel(ctx, cx, cy, r, 'VERT SPD');
    ctx.fillStyle = '#efe5cf';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    for (const v of [-2, -1, 0, 1, 2]) {
      const a = Math.PI + (v / 2.2) * (Math.PI * 0.78);
      ctx.strokeStyle = '#e5dcc8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.stroke();
      ctx.fillText(String(Math.abs(v)), cx + Math.cos(a) * (r - 26), cy + Math.sin(a) * (r - 26) + 4);
    }
    const clampedV = Math.max(-2000, Math.min(2000, state.vsiFpm));
    const vAng = Math.PI + (clampedV / 2200) * (Math.PI * 0.78);
    ctx.fillStyle = '#090d12';
    ctx.fillRect(cx - 28, cy + 18, 56, 20);
    ctx.fillStyle = '#ffd180';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`${clampedV >= 0 ? '+' : ''}${Math.round(clampedV)}`, cx, cy + 32);
    drawNeedle(ctx, cx, cy, vAng, r - 16, '#fff4dc', 3.2);
  }

  // 5. HEADING INDICATOR / DIRECTIONAL GYRO (bottom-center)
  {
    const cx = colX[1], cy = rowY[1];
    drawAnalogBezel(ctx, cx, cy, r, '');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((-state.headingDeg * Math.PI) / 180);
    const cardinals = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    for (let deg = 0; deg < 360; deg += 15) {
      const a = -Math.PI / 2 + (deg * Math.PI) / 180;
      const major = deg % 30 === 0;
      ctx.strokeStyle = major ? '#f2ead8' : '#7b8a99';
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - (major ? 14 : 9)), Math.sin(a) * (r - (major ? 14 : 9)));
      ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
      ctx.stroke();
      if (deg % 30 === 0) {
        const lbl = cardinals[deg] || String(deg / 10);
        ctx.fillStyle = cardinals[deg] ? '#f2b45a' : '#e6decb';
        ctx.fillText(lbl, Math.cos(a) * (r - 25), Math.sin(a) * (r - 25) + 5);
      }
    }
    ctx.restore();
    // Center orange aircraft silhouette & lubber triangle
    ctx.fillStyle = '#ff9c33';
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 5);
    ctx.lineTo(cx - 7, cy - r + 16);
    ctx.lineTo(cx + 7, cy - r + 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ff9c33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 18);
    ctx.lineTo(cx, cy + 16);
    ctx.moveTo(cx - 18, cy - 2);
    ctx.lineTo(cx + 18, cy - 2);
    ctx.stroke();
  }

  // 6. ENGINE RPM / TACHOMETER (bottom-right of 6-pack)
  {
    const cx = colX[2], cy = rowY[1];
    drawAnalogBezel(ctx, cx, cy, r, 'PROP RPM');
    const rpmToAng = (rpm) => Math.PI * 0.78 + (Math.min(3000, Math.max(0, rpm)) / 3000) * Math.PI * 1.44;
    ctx.strokeStyle = '#46c289';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, rpmToAng(1600), rpmToAng(2550));
    ctx.stroke();
    ctx.strokeStyle = '#e84c3d';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, rpmToAng(2550), rpmToAng(3000));
    ctx.stroke();

    ctx.fillStyle = '#090d12';
    ctx.fillRect(cx - 28, cy + 18, 56, 20);
    ctx.fillStyle = '#ffd180';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(state.rpm)), cx, cy + 32);
    drawNeedle(ctx, cx, cy, rpmToAng(state.rpm), r - 15, '#ff9c33', 3.4);
  }

  // --- RIGHT GLASS ENGINE + ILS GLIDESLOPE MFD (x = 576..1002, y = 74..424) ---
  renderGlassMfdCanvas(ctx, 578, 76, 424, 348, state, missionRuntime, warnings);
}

export function renderGlassMfdCanvas(ctx, x, y, w, h, state, missionRuntime, warnings) {
  ctx.fillStyle = '#0b1219';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#3f5061';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);

  // Header
  ctx.fillStyle = '#14202c';
  ctx.fillRect(x + 2, y + 2, w - 4, 28);
  ctx.fillStyle = '#f2b45a';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('ENG // ILS GLIDESLOPE MFD', x + 12, y + 21);
  ctx.fillStyle = '#8ce5c3';
  ctx.textAlign = 'right';
  ctx.fillText(missionRuntime ? missionRuntime.objectiveShort : 'NAV', x + w - 12, y + 21);

  // Left half of MFD: Segmented Fuel / Hull / Throttle / CHT bars with 0 / 50 / 100 scale header
  ctx.fillStyle = '#8aa1b5';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('0', x + 14, y + 42);
  ctx.textAlign = 'center';
  ctx.fillText('50', x + 110, y + 42);
  ctx.textAlign = 'right';
  ctx.fillText('100', x + 206, y + 42);

  const bars = [
    { name: 'FUEL RESERVE', val: state.fuelPct, col: state.fuelPct < 24 ? '#ff5c38' : '#4ee09c' },
    { name: 'AIRFRAME HULL', val: state.hullPct, col: state.hullPct < 60 ? '#f2b45a' : '#4ee09c' },
    { name: 'THROTTLE POS', val: state.throttle * 100, col: '#5dc2f2' },
    { name: 'ENGINE CHT', val: state.chtPct, col: state.chtPct > 84 ? '#ff5c38' : '#f2b45a' },
  ];

  bars.forEach((b, idx) => {
    const by = y + 56 + idx * 52;
    ctx.fillStyle = '#a4b5c4';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(b.name, x + 14, by);
    ctx.fillStyle = '#f2ece1';
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.round(b.val)}%`, x + 206, by);

    const segs = 16;
    const filled = Math.round((b.val / 100) * segs);
    for (let s = 0; s < segs; s++) {
      ctx.fillStyle = s < filled ? b.col : '#1d2935';
      ctx.fillRect(x + 14 + s * 12, by + 8, 9, 18);
    }
  });

  // Right half of MFD: Live ILS Localizer & Glideslope Crosshairs for Valvik RWY 36
  const ix = x + 318;
  const iy = y + 132;
  const ir = 76;
  ctx.fillStyle = '#0f1a24';
  ctx.beginPath();
  ctx.arc(ix, iy, ir, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#33485c';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#f2b45a';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('ILS RWY 36', ix, iy - ir - 8);

  // Localizer & glideslope deviation needles
  const rwy = RUNWAYS[0];
  const locErr = Math.max(-1, Math.min(1, (state.position.x - rwy.x) / 90));
  const distZ = Math.max(40, state.position.z - rwy.thresholdZ);
  const idealY = rwy.y + distZ * Math.tan((3.0 * Math.PI) / 180);
  const gsErr = Math.max(-1, Math.min(1, (state.position.y - idealY) / 42));

  // Crosshair dots
  ctx.fillStyle = '#4e6378';
  for (let d = -2; d <= 2; d++) {
    ctx.beginPath();
    ctx.arc(ix + d * 22, iy, 2.5, 0, Math.PI * 2);
    ctx.arc(ix, iy + d * 22, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Live yellow ILS needles
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(ix - locErr * 56, iy - 54);
  ctx.lineTo(ix - locErr * 56, iy + 54);
  ctx.moveTo(ix - 54, iy + gsErr * 56);
  ctx.lineTo(ix + 54, iy + gsErr * 56);
  ctx.stroke();

  // Bottom MFD Status Cells
  const statusY = y + h - 66;
  const cells = [
    { k: 'WIND', v: missionRuntime ? `${missionRuntime.weather.windKt} KT` : '08 KT' },
    { k: 'AGL', v: `${Math.round(state.aglFt)} FT` },
    { k: 'STATUS', v: warnings.length ? warnings[0].code : 'NOMINAL' },
  ];
  cells.forEach((c, idx) => {
    const cx0 = x + 14 + idx * 134;
    ctx.fillStyle = '#13202c';
    ctx.fillRect(cx0, statusY, 126, 50);
    ctx.strokeStyle = '#2d3f50';
    ctx.strokeRect(cx0, statusY, 126, 50);
    ctx.fillStyle = '#7e93a6';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(c.k, cx0 + 8, statusY + 17);
    ctx.fillStyle = c.k === 'STATUS' && warnings.length ? '#ff6a4d' : '#8ce5c3';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(c.v, cx0 + 8, statusY + 38);
  });
}

function renderCombinerHudCanvas(ctx, state) {
  const W = 512;
  const H = 384;
  ctx.clearRect(0, 0, W, H);

  // Translucent collimator green glass tint with crisp enclosed circular collimated sight ring
  ctx.fillStyle = 'rgba(12, 30, 26, 0.14)';
  ctx.fillRect(10, 10, W - 20, H - 20);
  ctx.strokeStyle = 'rgba(124, 255, 196, 0.52)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  ctx.shadowColor = 'rgba(0, 18, 12, 0.92)';
  ctx.shadowBlur = 5;

  const cx = W / 2;
  const cy = H / 2;

  // Crisp collimated circular approach sight ring framing the runway threshold cleanly
  ctx.strokeStyle = 'rgba(148, 255, 206, 0.72)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.stroke();
  for (let a = 0; a < 360; a += 30) {
    const rad = (a * Math.PI) / 180;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * 116, cy + Math.sin(rad) * 116);
    ctx.lineTo(cx + Math.cos(rad) * 126, cy + Math.sin(rad) * 126);
    ctx.stroke();
  }

  // Pitch ladder + horizon bar
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-state.roll);
  const pyOff = state.pitch * 260;

  ctx.strokeStyle = 'rgba(128, 255, 186, 0.88)';
  ctx.fillStyle = 'rgba(128, 255, 186, 0.92)';
  ctx.font = 'bold 14px monospace';
  ctx.lineWidth = 2.2;

  // Horizon line
  ctx.beginPath();
  ctx.moveTo(-110, pyOff);
  ctx.lineTo(-34, pyOff);
  ctx.moveTo(34, pyOff);
  ctx.lineTo(110, pyOff);
  ctx.stroke();

  for (const deg of [-10, -5, 5, 10]) {
    const y = pyOff - (deg * Math.PI / 180) * 260;
    ctx.setLineDash(deg < 0 ? [8, 6] : []);
    ctx.beginPath();
    ctx.moveTo(-64, y);
    ctx.lineTo(-24, y);
    ctx.moveTo(24, y);
    ctx.lineTo(64, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'right';
    ctx.fillText(String(deg), -70, y + 5);
    ctx.textAlign = 'left';
    ctx.fillText(String(deg), 70, y + 5);
  }
  ctx.restore();

  // Flight Path Vector (velocity vector symbol)
  ctx.strokeStyle = '#9effcb';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.moveTo(cx - 26, cy);
  ctx.lineTo(cx - 11, cy);
  ctx.moveTo(cx + 11, cy);
  ctx.lineTo(cx + 26, cy);
  ctx.moveTo(cx, cy - 11);
  ctx.lineTo(cx, cy - 21);
  ctx.stroke();

  // Compact speed / alt ticks on combiner edges (heading lives on top compass tape)
  ctx.fillStyle = '#9effcb';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(state.airspeedKt)} KT`, 24, cy + 6);
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(state.altitudeFt)} FT`, W - 24, cy + 6);
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`ILS · PAPI LOCK`, cx, H - 22);
}
