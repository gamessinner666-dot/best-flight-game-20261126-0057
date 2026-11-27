// Six original Nordic bush-flight & rescue sorties with 3D target rings, drop zones, wildfires, and landing grades.
import * as THREE from 'three';
import { RUNWAYS, sampleTerrainHeight } from './terrainWorld.js';

export const MISSIONS = [
  {
    id: 'harbor-mail',
    number: '01',
    title: 'HARBOR MAIL RUN',
    tag: 'GOLDEN',
    weather: 'golden',
    windKt: 8,
    windDirDeg: 45,
    fuelStart: 88,
    desc: 'Thread 6 coastal fjord rings and grease a centerline landing on Valvik RWY 36.',
    goalType: 'rings-land',
    defaultAirframe: 'cormorant',
    targetRunwayId: 'valvik',
    spawn: { x: 26, y: 112, z: 980, headingDeg: 356, speedKt: 126, throttle: 0.76, gearDown: false, flaps: 0 },
    rings: [
      { x: 18, y: 98, z: 760 },
      { x: -95, y: 92, z: 460 },
      { x: -165, y: 88, z: -120 },
      { x: -55, y: 105, z: -560 },
      { x: 110, y: 118, z: -180 },
      { x: 0, y: 46, z: 390 }, // Final approach gate lining up RWY 36!
    ],
    radioOpening: 'VALVIK TWR 118.6 · Cormorant 48, twin turbines nominal — thread 6 coastal gates and report final RWY 36.',
  },
  {
    id: 'glacier-drop',
    number: '02',
    title: 'GRANITE GORGE DROP',
    tag: 'CANYON',
    weather: 'dawn',
    windKt: 13,
    windDirDeg: 295,
    fuelStart: 78,
    desc: 'Low-pass parachute supply drops [Space] onto 3 red-granite canyon camps, then return.',
    goalType: 'supply-drop',
    defaultAirframe: 'tern',
    targetRunwayId: 'valvik',
    spawn: { x: -915, y: 122, z: 480, headingDeg: 352, speedKt: 98, throttle: 0.82, gearDown: false, flaps: 1 },
    drops: [
      { x: -928, z: 120, name: 'SOUTH GLACIER CAMP' },
      { x: -958, z: -260, name: 'CANYON FLOOR STATION' },
      { x: -905, z: -690, name: 'NORTH RIDGE SURVEY' },
    ],
    radioOpening: 'CANYON OPS 122.4 · Tern 62, fly slow with flaps and press [SPACE] over each flare pad.',
  },
  {
    id: 'storm-crosswind',
    number: '03',
    title: 'SQUALL CROSSWIND ILS',
    tag: 'SQUALL',
    weather: 'squall',
    windKt: 18,
    windDirDeg: 278,
    fuelStart: 32,
    desc: '18-knot crosswind & rain squall on reserve fuel — ride PAPI glideslope to RWY 36.',
    goalType: 'rings-land',
    defaultAirframe: 'shearwater',
    targetRunwayId: 'valvik',
    spawn: { x: 165, y: 155, z: 1120, headingDeg: 344, speedKt: 86, throttle: 0.64, gearDown: true, flaps: 1 },
    rings: [
      { x: 78, y: 118, z: 860 },
      { x: 24, y: 82, z: 610 },
      { x: 0, y: 48, z: 390 },
    ],
    radioOpening: 'VALVIK APP 119.2 · Wind 278 at 18 KT gusting, fuel 32% — ILS RWY 36 cleared.',
  },
  {
    id: 'wildfire-scoop',
    number: '04',
    title: 'WILDFIRE BAY SCOOP',
    tag: 'WILDFIRE',
    weather: 'wildfire',
    windKt: 11,
    windDirDeg: 115,
    fuelStart: 82,
    desc: 'Skim Valvik Bay (< 45 FT) to fill water tank, then press [SPACE] to douse 2 ridge fires.',
    goalType: 'wildfire',
    defaultAirframe: 'tern',
    targetRunwayId: 'ridge',
    spawn: { x: -40, y: 62, z: 960, headingDeg: 358, speedKt: 84, throttle: 0.68, gearDown: false, flaps: 1 },
    scoopZone: { x: 0, z: 610, radius: 195 },
    fires: [
      { x: 540, z: 110, name: 'EAST PINE RIDGE FIRE' },
      { x: 880, z: -180, name: 'TIMBER CREST BLAZE' },
    ],
    radioOpening: 'FIRE CONTROL 124.0 · Skim Valvik Bay below 45 FT to fill tanks, then douse both ridge fires.',
  },
  {
    id: 'dead-stick',
    number: '05',
    title: 'DEAD-STICK GLIDE',
    tag: 'GLIDE',
    weather: 'twilight',
    windKt: 7,
    windDirDeg: 15,
    fuelStart: 12,
    desc: 'Engine seized at 2,200 FT over the fjord peaks. Pitch for 76 KT best glide to RWY 36.',
    goalType: 'rings-land',
    defaultAirframe: 'cormorant',
    targetRunwayId: 'valvik',
    spawn: { x: -120, y: 660, z: 1380, headingDeg: 6, speedKt: 92, throttle: 0, gearDown: false, flaps: 0, engineFailed: true },
    rings: [
      { x: -55, y: 360, z: 920 },
      { x: -12, y: 175, z: 580 },
      { x: 0, y: 58, z: 360 },
    ],
    radioOpening: 'MAYDAY RELAY · Engine out! Hold 76 KT best glide, drop gear late, RWY 36 is clear.',
  },
  {
    id: 'night-medevac',
    number: '06',
    title: 'LIGHTHOUSE MEDEVAC',
    tag: 'NIGHT',
    weather: 'night',
    windKt: 10,
    windDirDeg: 320,
    fuelStart: 64,
    desc: 'High-speed twilight relay from Valvik Harbor past the lighthouse to Skerry Outpost.',
    goalType: 'rings-land',
    defaultAirframe: 'cormorant',
    targetRunwayId: 'skerry',
    spawn: { x: 0, y: 18, z: 215, headingDeg: 0, speedKt: 42, throttle: 0.86, gearDown: true, flaps: 1 },
    rings: [
      { x: -120, y: 95, z: -310 },
      { x: 180, y: 135, z: -690 },
      { x: 560, y: 125, z: -860 },
      { x: 820, y: 58, z: -760 },
    ],
    radioOpening: 'MEDEVAC DISPATCH · Urgent transfer to Skerry Outpost RWY 36 — watch CHT at high power.',
  },
];

export function getMissionSpec(id) {
  return MISSIONS.find((m) => m.id === id) || MISSIONS[0];
}

function buildRingMesh(index, isNext) {
  const g = new THREE.Group();
  // Sleek, delicate semi-transparent luminous ring so runway & PAPI sightlines remain 100% clear through it!
  const outerMat = new THREE.MeshBasicMaterial({
    color: isNext ? 0xffd275 : 0x56c7a3,
    transparent: true,
    opacity: isNext ? 0.82 : 0.36,
  });
  const innerMat = new THREE.MeshBasicMaterial({
    color: isNext ? 0xfff8e2 : 0x9cf0d5,
    transparent: true,
    opacity: isNext ? 0.56 : 0.2,
    side: THREE.DoubleSide,
  });

  const torus = new THREE.Mesh(new THREE.TorusGeometry(23, 0.58, 12, 44), outerMat);
  g.add(torus);

  const innerRing = new THREE.Mesh(new THREE.TorusGeometry(20.2, 0.24, 8, 40), innerMat);
  g.add(innerRing);

  // Four crisp directional chevron ticks
  for (let k = 0; k < 4; k++) {
    const ang = (k * Math.PI) / 2;
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.6, 0.95), outerMat);
    tick.position.set(Math.cos(ang) * 24.4, Math.sin(ang) * 24.4, 0);
    tick.rotation.z = ang + Math.PI / 2;
    g.add(tick);
  }

  return { group: g, outerMat, innerMat, index };
}

function buildDropPadMesh(x, z) {
  const y = Math.max(2, sampleTerrainHeight(x, z));
  const g = new THREE.Group();
  g.position.set(x, y + 0.35, z);

  // Timber & steel helipad / drop zone with glowing orange H-cross & target circle
  const pad = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.9, 28),
    new THREE.MeshStandardMaterial({ color: 0x383e45, roughness: 0.85 })
  );
  pad.receiveShadow = true;
  g.add(pad);

  const crossMat = new THREE.MeshBasicMaterial({ color: 0xff8a33 });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(18, 1.1, 3.2), crossMat);
  const bar2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.1, 18), crossMat);
  g.add(bar1, bar2);

  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(19, 22, 32),
    new THREE.MeshBasicMaterial({ color: 0xffbe55, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.y = 0.55;
  g.add(glowRing);

  // Camp truck + canvas survey tent beside the drop pad
  const tent = new THREE.Mesh(
    new THREE.ConeGeometry(5.5, 5.2, 4),
    new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.85 })
  );
  tent.position.set(-20, 2.6, -12);
  g.add(tent);

  const truck = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.4, 8.6),
    new THREE.MeshStandardMaterial({ color: 0x3b4d3e, roughness: 0.78 })
  );
  truck.position.set(20, 1.8, -8);
  g.add(truck);

  // Warm glowing signal flare pot + orange local canyon bounce light
  const flareCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffb347 })
  );
  flareCore.position.set(6, 1.4, 6);
  g.add(flareCore);
  const flareLight = new THREE.PointLight(0xff8c2b, 5.5, 95);
  flareLight.position.set(6, 7.5, 6);
  g.add(flareLight);

  return { group: g, glowRing, pos: new THREE.Vector3(x, y, z) };
}

export function createMissionState(scene, mission) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const rings = (mission.rings || []).map((r, i) => {
    const obj = buildRingMesh(i, i === 0);
    obj.group.position.set(r.x, r.y, r.z);
    worldGroup.add(obj.group);
    return { ...r, ...obj, passed: false };
  });

  const drops = (mission.drops || []).map((d) => {
    const pad = buildDropPadMesh(d.x, d.z);
    worldGroup.add(pad.group);
    return { ...d, ...pad, delivered: false };
  });

  const fires = (mission.fires || []).map((f) => {
    const fy = Math.max(4, sampleTerrainHeight(f.x, f.z));
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(16, 20, 28),
      new THREE.MeshBasicMaterial({ color: 0xff5a2b, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(f.x, fy + 1.2, f.z);
    worldGroup.add(ring);
    return { ...f, pos: new THREE.Vector3(f.x, fy, f.z), ring, doused: false };
  });

  const targetRunway = RUNWAYS.find((r) => r.id === mission.targetRunwayId) || RUNWAYS[0];

  const runtime = {
    mission,
    weather: { windKt: mission.windKt, windDirDeg: mission.windDirDeg },
    worldGroup,
    rings,
    drops,
    fires,
    targetRunway,
    elapsedSec: 0,
    score: 0,
    completedObjectives: 0,
    totalObjectives: rings.length || drops.length || fires.length,
    readyToLand: false,
    radioText: mission.radioOpening,
    objectiveShort: '',
    nextWaypoint: null,
    finished: false,
    debrief: null,
    dispose() {
      scene.remove(worldGroup);
    },
  };

  syncMissionPointers(runtime);
  return runtime;
}

function syncMissionPointers(rt) {
  const m = rt.mission;
  if (m.goalType === 'rings-land') {
    const nextRing = rt.rings.find((r) => !r.passed);
    rt.completedObjectives = rt.rings.filter((r) => r.passed).length;
    if (nextRing) {
      rt.readyToLand = false;
      rt.nextWaypoint = { x: nextRing.x, y: nextRing.y, z: nextRing.z, label: `GATE ${rt.completedObjectives + 1}/${rt.rings.length}`, kind: 'ring' };
      rt.objectiveShort = `RING ${rt.completedObjectives}/${rt.rings.length}`;
    } else {
      rt.readyToLand = true;
      rt.nextWaypoint = { x: rt.targetRunway.x, y: rt.targetRunway.y + 8, z: rt.targetRunway.thresholdZ, label: `${rt.targetRunway.rwyCode} FINAL`, kind: 'runway' };
      rt.objectiveShort = `LAND ${rt.targetRunway.rwyCode}`;
    }
    rt.rings.forEach((r) => {
      const isCur = nextRing && r.index === nextRing.index;
      r.group.visible = !r.passed;
      r.outerMat.color.setHex(isCur ? 0xffcb66 : 0x56c7a3);
      r.outerMat.opacity = isCur ? 0.94 : 0.35;
      r.innerMat.opacity = isCur ? 0.65 : 0.16;
    });
  } else if (m.goalType === 'supply-drop') {
    const nextDrop = rt.drops.find((d) => !d.delivered);
    rt.completedObjectives = rt.drops.filter((d) => d.delivered).length;
    if (nextDrop) {
      rt.readyToLand = false;
      rt.nextWaypoint = { x: nextDrop.pos.x, y: nextDrop.pos.y + 28, z: nextDrop.pos.z, label: nextDrop.name, kind: 'drop' };
      rt.objectiveShort = `DROP ${rt.completedObjectives}/${rt.drops.length}`;
    } else {
      rt.readyToLand = true;
      rt.nextWaypoint = { x: rt.targetRunway.x, y: rt.targetRunway.y + 8, z: rt.targetRunway.thresholdZ, label: `${rt.targetRunway.rwyCode} FINAL`, kind: 'runway' };
      rt.objectiveShort = `RTB ${rt.targetRunway.rwyCode}`;
    }
  } else if (m.goalType === 'wildfire') {
    const nextFire = rt.fires.find((f) => !f.doused);
    rt.completedObjectives = rt.fires.filter((f) => f.doused).length;
    if (nextFire) {
      rt.readyToLand = false;
      rt.nextWaypoint = { x: nextFire.pos.x, y: nextFire.pos.y + 34, z: nextFire.pos.z, label: nextFire.name, kind: 'fire' };
      rt.objectiveShort = `FIRE ${rt.completedObjectives}/${rt.fires.length}`;
    } else {
      rt.readyToLand = true;
      rt.nextWaypoint = { x: rt.targetRunway.x, y: rt.targetRunway.y + 8, z: rt.targetRunway.thresholdZ, label: `${rt.targetRunway.rwyCode} FINAL`, kind: 'runway' };
      rt.objectiveShort = `LAND ${rt.targetRunway.rwyCode}`;
    }
  }
}

export function stepMissionProgress(rt, state, dt, timeSec, fx, audio, actionPressed) {
  if (rt.finished) return;
  rt.elapsedSec += dt;

  // Animate active rings & flare/fire plumes
  for (const r of rt.rings) {
    if (!r.passed) {
      r.group.children[1].rotation.z = timeSec * 1.4;
    }
  }
  for (const d of rt.drops) {
    if (!d.delivered) {
      d.glowRing.scale.setScalar(1 + Math.sin(timeSec * 3.5) * 0.08);
      if (Math.random() < dt * 10) {
        fx.emitSignalFlareSmoke(d.pos);
      }
    }
  }
  for (const f of rt.fires) {
    if (!f.doused && Math.random() < dt * 18) {
      fx.emitWildfirePlume(f.pos);
    }
  }

  // Ring collection
  if (rt.mission.goalType === 'rings-land') {
    const cur = rt.rings.find((r) => !r.passed);
    if (cur) {
      const dist = state.position.distanceTo(new THREE.Vector3(cur.x, cur.y, cur.z));
      if (dist < 28) {
        cur.passed = true;
        rt.score += 450;
        audio.playEventSound('ring');
        syncMissionPointers(rt);
        rt.radioText = rt.readyToLand
          ? `VALVIK TWR 118.6 · All gates cleared! PAPI active — cleared to land ${rt.targetRunway.rwyCode}.`
          : `VALVIK TWR 118.6 · Gate ${rt.completedObjectives}/${rt.rings.length} logged — proceed next waypoint.`;
      }
    }
  }

  // Supply crate parachute drop ([Space])
  if (rt.mission.goalType === 'supply-drop' && actionPressed) {
    fx.spawnParachuteCrate(state.position, state.velocity);
    audio.playEventSound('drop');
    for (const d of rt.drops) {
      if (d.delivered) continue;
      const hd = Math.hypot(state.position.x - d.pos.x, state.position.z - d.pos.z);
      if (hd < 115 && state.aglFt < 460) {
        d.delivered = true;
        d.glowRing.material.color.setHex(0x4ee09c);
        rt.score += 850;
        syncMissionPointers(rt);
        rt.radioText = `CANYON OPS 122.4 · ${d.name} crate on target! Fuel ${Math.round(state.fuelPct)}%, CHT ${Math.round(state.chtPct)}%.`;
        break;
      }
    }
  }

  // Wildfire water scoop & drop
  if (rt.mission.goalType === 'wildfire') {
    const sz = rt.mission.scoopZone;
    const distScoop = Math.hypot(state.position.x - sz.x, state.position.z - sz.z);
    if (distScoop < sz.radius && state.position.y < 14 && state.position.y > 2) {
      state.waterPct = Math.min(100, state.waterPct + dt * 45);
      if (Math.random() < dt * 24) fx.emitWaterSpray(state.position);
      rt.radioText = `FIRE CONTROL · Scooping bay water (${Math.round(state.waterPct)}%) — hold level!`;
    }
    if (actionPressed && state.waterPct > 25) {
      state.waterPct = 0;
      fx.emitWaterSpray(state.position, 22);
      audio.playEventSound('drop');
      for (const f of rt.fires) {
        if (f.doused) continue;
        const hd = Math.hypot(state.position.x - f.pos.x, state.position.z - f.pos.z);
        if (hd < 130 && state.aglFt < 520) {
          f.doused = true;
          f.ring.visible = false;
          rt.score += 1100;
          syncMissionPointers(rt);
          rt.radioText = `FIRE CONTROL · ${f.name} extinguished! Divert to ${rt.targetRunway.name}.`;
          break;
        }
      }
    }
  }

  // Sortie Completion / Crash Debrief trigger
  if (state.crashed) {
    rt.finished = true;
    rt.debrief = evaluateLandingGrade(rt, state, true);
  } else if (state.stoppedOnRunway) {
    rt.finished = true;
    rt.debrief = evaluateLandingGrade(rt, state, false);
  }
}

export function evaluateLandingGrade(rt, state, isCrash) {
  if (isCrash) {
    return {
      isCrash: true,
      rank: 'F',
      verdict: `INCIDENT // ${state.crashReason}`,
      sinkText: `${Math.round(state.vsiFpm)} FPM`,
      centerText: state.onRunway ? `${state.touchdownCenterlineM.toFixed(1)} M OFF` : 'OFF RUNWAY',
      speedText: `${Math.round(state.airspeedKt)} KT`,
      fuelHullText: `${Math.round(state.fuelPct)}% / ${Math.round(state.hullPct)}%`,
      chtText: `${Math.round(state.peakChtPct)}% CHT`,
      objText: `${rt.completedObjectives}/${rt.totalObjectives} · ${formatClock(rt.elapsedSec)}`,
      score: Math.round(rt.score * 0.4),
      note: 'Review sink rate, airspeed, and landing gear state before committing to final flare.',
    };
  }

  const absSink = Math.abs(state.touchdownSinkFpm || 120);
  const centerPct = Math.max(0, Math.min(100, Math.round(100 - (state.touchdownCenterlineM / 18) * 100)));
  const landingBonus = absSink < 160 ? 1500 : absSink < 260 ? 1100 : 700;
  const fuelBonus = Math.round(state.fuelPct * 14);
  const hullBonus = Math.round(state.hullPct * 12);
  const totalScore = Math.round(rt.score + landingBonus + fuelBonus + hullBonus);

  let rank = 'B';
  let verdict = `FIRM LANDING (${state.touchdownSinkFpm} FPM)`;
  if (absSink <= 165 && centerPct >= 86 && rt.completedObjectives >= rt.totalObjectives) {
    rank = 'S';
    verdict = `GREASER TOUCHDOWN (${state.touchdownSinkFpm} FPM)`;
  } else if (absSink <= 280 && rt.completedObjectives >= Math.max(1, rt.totalObjectives - 1)) {
    rank = 'A';
    verdict = `SMOOTH TOUCHDOWN (${state.touchdownSinkFpm} FPM)`;
  }

  return {
    isCrash: false,
    rank,
    verdict,
    sinkText: `${state.touchdownSinkFpm} FPM`,
    centerText: `${centerPct}% · ${state.touchdownCenterlineM.toFixed(1)} M`,
    speedText: `${state.touchdownSpeedKt} KT`,
    fuelHullText: `${Math.round(state.fuelPct)}% / ${Math.round(state.hullPct)}%`,
    chtText: `${Math.round(state.peakChtPct)}% CHT`,
    objText: `${rt.completedObjectives}/${rt.totalObjectives} · ${formatClock(rt.elapsedSec)}`,
    score: totalScore,
    note: rank === 'S'
      ? `Textbook centerline flare on ${rt.targetRunway.rwyCode} with disciplined throttle and fuel reserve.`
      : `Clean arrival on ${rt.targetRunway.name}. Trim approach speed and fuel burn for Rank S.`,
  };
}

export function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
