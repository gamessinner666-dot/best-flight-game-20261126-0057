// Deterministic real-engine screenshot presets (?shot=cover|cockpit|canyon|debrief) for reproducible visual inspection.
import * as THREE from 'three';

export function parseShotQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function applyShotPreset(shotName, ctx) {
  const { loadSortie, setCameraMode, openDebriefPanel, fx, getFlightState, getMissionRuntime } = ctx;

  if (shotName === 'cover') {
    // 1. Golden-hour chase view: Twin-prop sculpted V-62 TERN banking cleanly left-of-center while final ring & RWY 36 align dead-center!
    loadSortie('harbor-mail', 'tern', { hideOverlay: true });
    const st = getFlightState();
    const rt = getMissionRuntime();
    for (let i = 0; i < 5; i++) rt.rings[i].passed = true;
    rt.completedObjectives = 5;
    rt.score = 2250;
    rt.elapsedSec = 78;
    rt.nextWaypoint = { x: 0, y: 38, z: 335, label: 'GATE 6/6 · RWY 36', kind: 'ring' };
    rt.objectiveShort = 'RING 5/6';
    rt.rings.forEach((r, idx) => {
      r.group.visible = idx === 5;
      r.group.position.set(0, 38, 335); // Dead-center on RWY 36 final approach axis!
      r.outerMat.color.setHex(0xffcb66);
      r.outerMat.opacity = 0.96;
    });
    rt.radioText = 'VALVIK TWR 118.6 · Tern 62, final gate aligned — PAPI on glideslope, cleared to land RWY 36.';

    st.position.set(-22, 57, 488);
    st.yaw = 0.13;
    st.pitch = -0.044;
    st.roll = 0.28;
    st.airspeedKt = 96;
    st.groundSpeedKt = 94;
    st.vsiFpm = -220;
    st.altitudeFt = Math.round(st.position.y * 3.28084);
    st.aglFt = Math.round((st.position.y - 1) * 3.28084);
    st.headingDeg = 7;
    st.throttle = 0.72;
    st.flaps = 1;
    st.gearDown = false; // Sleek clean banking approach silhouette (gear drops on short final in cockpit!)
    st.fuelPct = 78;
    st.hullPct = 98;
    st.chtPct = 66;
    st.gLoad = 1.22;
    st.aileronCmd = 0.34;
    st.rpm = 2240;

    // Sleek luminous wingtip condensation contrails streaming visibly aft from both banking wingtips
    const euler = new THREE.Euler(st.pitch, -st.yaw, -st.roll, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(euler);
    const lStart = new THREE.Vector3(-8.8, 1.05, -0.5).applyQuaternion(q).add(st.position);
    const rStart = new THREE.Vector3(8.8, 1.05, -0.5).applyQuaternion(q).add(st.position);
    const aftDir = new THREE.Vector3(0, 0.15, 1).applyQuaternion(q).normalize();
    const leftPts = [];
    const rightPts = [];
    for (let k = 0; k < 10; k++) {
      const d = k * 2.8;
      leftPts.push(lStart.clone().addScaledVector(aftDir, d));
      rightPts.push(rStart.clone().addScaledVector(aftDir, d));
    }
    fx.addVortexRibbon(leftPts, 0xf8fcff, 0.52);
    fx.addVortexRibbon(rightPts, 0xf8fcff, 0.52);

    setCameraMode('chase');
    return true;
  }

  if (shotName === 'cockpit') {
    // 2. Full 3D lit analog 6-pack + ILS MFD cockpit view framing Valvik RWY 36, PAPI lights & golden gate ahead!
    loadSortie('harbor-mail', 'shearwater', { hideOverlay: true });
    const st = getFlightState();
    const rt = getMissionRuntime();
    for (let i = 0; i < 5; i++) rt.rings[i].passed = true;
    rt.completedObjectives = 5;
    rt.score = 2700;
    rt.elapsedSec = 94;
    rt.nextWaypoint = { x: 0, y: 24, z: 235, label: 'RWY 36 FINAL', kind: 'runway' };
    rt.objectiveShort = 'LAND RWY 36';
    rt.rings.forEach((r, idx) => {
      r.group.visible = idx === 5;
      r.group.position.set(0, 36, 330);
    });
    rt.radioText = 'VALVIK TWR 118.6 · Wind 045 at 08 KT — two white, two red on PAPI, cleared to land RWY 36.';

    st.position.set(0, 56, 515);
    st.yaw = 0.0;
    st.pitch = -0.025;
    st.roll = 0.0;
    st.airspeedKt = 74;
    st.groundSpeedKt = 72;
    st.vsiFpm = -280;
    st.altitudeFt = Math.round(st.position.y * 3.28084);
    st.aglFt = Math.round((st.position.y - 14) * 3.28084);
    st.headingDeg = 0;
    st.throttle = 0.44;
    st.flaps = 2;
    st.gearDown = true;
    st.fuelPct = 62;
    st.hullPct = 96;
    st.chtPct = 58;
    st.gLoad = 1.02;
    st.rpm = 1680;
    setCameraMode('cockpit');
    return true;
  }

  if (shotName === 'canyon') {
    // 3. Sunlit Alpine Dawn Canyon Supply Drop in twin-prop V-62 TERN over turquoise river, parachute crate & low fuel/hot CHT
    loadSortie('glacier-drop', 'tern', { hideOverlay: true });
    const st = getFlightState();
    const rt = getMissionRuntime();
    rt.drops[0].delivered = true;
    rt.completedObjectives = 1;
    rt.score = 1700;
    rt.elapsedSec = 89;
    rt.nextWaypoint = { x: -975, y: 38, z: -260, label: 'CANYON FLOOR STATION', kind: 'drop' };
    rt.objectiveShort = 'DROP 2/3';
    rt.radioText = 'CANYON OPS 122.4 · Supply crate deployed! Fuel 34%, CHT 86% — ease throttle and divert RWY 36.';

    st.position.set(-922, 74, -124);
    st.yaw = -0.18;
    st.pitch = 0.02;
    st.roll = -0.32;
    st.airspeedKt = 104;
    st.groundSpeedKt = 101;
    st.vsiFpm = 180;
    st.altitudeFt = Math.round(st.position.y * 3.28084);
    st.aglFt = 178;
    st.headingDeg = 350;
    st.throttle = 0.88;
    st.flaps = 1;
    st.gearDown = false;
    st.fuelPct = 34;
    st.hullPct = 76;
    st.chtPct = 86;
    st.gLoad = 1.48;
    st.rpm = 2520;

    // Prominent billowing golden flare smoke column + striped parachute crate clearly separated from Tern wing
    const padPos = rt.drops[1].pos;
    const crate = fx.spawnParachuteCrate(
      new THREE.Vector3(padPos.x - 18, padPos.y + 34, padPos.z + 48),
      new THREE.Vector3(0, -4, 0)
    );
    crate.rotation.z = 0.1;
    for (let s = 0; s < 18; s++) {
      fx.emitSignalFlareSmoke(
        new THREE.Vector3(padPos.x - 6 - s * 1.1, padPos.y + s * 1.9, padPos.z + 8),
        s * 0.65
      );
    }
    // Subtle wingtip contrails streaming cleanly from Twin-Prop Tern's actual rotated wingtips
    const cEuler = new THREE.Euler(st.pitch, -st.yaw, -st.roll, 'YXZ');
    const cQ = new THREE.Quaternion().setFromEuler(cEuler);
    const cL = new THREE.Vector3(-8.8, 1.05, -0.5).applyQuaternion(cQ).add(st.position);
    const cR = new THREE.Vector3(8.8, 1.05, -0.5).applyQuaternion(cQ).add(st.position);
    const cAft = new THREE.Vector3(0, -0.08, 1).applyQuaternion(cQ).normalize();
    const lPts = [];
    const rPts = [];
    for (let k = 0; k < 10; k++) {
      const d = k * 3.0;
      lPts.push(cL.clone().addScaledVector(cAft, d));
      rPts.push(cR.clone().addScaledVector(cAft, d));
    }
    fx.addVortexRibbon(lPts, 0xfff2e0, 0.48);
    fx.addVortexRibbon(rPts, 0xfff2e0, 0.48);

    setCameraMode('chase');
    return true;
  }

  if (shotName === 'debrief') {
    // 4. Scored landing debrief + Hangar (3 airframes) + 6-Mission Dispatch framing Shearwater cleanly centered on RWY 36
    loadSortie('harbor-mail', 'shearwater', { hideOverlay: false });
    const st = getFlightState();
    const rt = getMissionRuntime();
    st.position.set(1.5, 16.35, -18);
    st.yaw = -2.28; // Scenic 3/4 front-side hero angle showing nose prop, livery, cabin & control tower!
    st.pitch = 0.02;
    st.roll = 0;
    st.airspeedKt = 0;
    st.groundSpeedKt = 0;
    st.onGround = true;
    st.gearDown = true;
    st.flaps = 2;
    st.throttle = 0.08;
    st.rpm = 820;
    st.fuelPct = 48;
    st.hullPct = 97;
    st.peakChtPct = 74;
    st.touchdownSinkFpm = -108;
    st.touchdownSpeedKt = 66;
    st.touchdownCenterlineM = 1.2;

    rt.completedObjectives = 6;
    rt.totalObjectives = 6;
    rt.elapsedSec = 102;
    rt.score = 2700;
    rt.finished = true;
    rt.debrief = {
      isCrash: false,
      rank: 'S',
      verdict: 'GREASER TOUCHDOWN (-108 FPM)',
      sinkText: '-108 FPM',
      centerText: '98% · 1.2 M',
      speedText: '66 KT',
      fuelHullText: '48% / 97%',
      chtText: '74% CHT',
      objText: '6/6 · 01:42',
      score: 5420,
      note: 'Textbook centerline flare on RWY 36 with disciplined throttle and fuel reserve.',
    };

    // No ground blotches under nose — clean sunlit runway reflection & distant beacon vista
    setCameraMode('orbit');
    openDebriefPanel(rt.debrief);
    return true;
  }

  return false;
}
