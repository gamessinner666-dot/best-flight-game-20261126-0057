// Deterministic real-engine screenshot presets (?shot=cover|cockpit|canyon|debrief) showcasing V-48 CORMORANT & Valvik Fjord.
import * as THREE from 'three';

export function parseShotQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function applyShotPreset(shotName, ctx) {
  const { loadSortie, setCameraMode, openDebriefPanel, fx, getFlightState, getMissionRuntime } = ctx;

  if (shotName === 'cover') {
    // 1. Golden-hour chase view: Flagship V-48 CORMORANT twin-turboprop amphib banking onto Valvik RWY 36 final!
    loadSortie('harbor-mail', 'cormorant', { hideOverlay: true });
    const st = getFlightState();
    const rt = getMissionRuntime();
    for (let i = 0; i < 5; i++) rt.rings[i].passed = true;
    rt.completedObjectives = 5;
    rt.score = 2650;
    rt.elapsedSec = 74;
    rt.nextWaypoint = { x: 0, y: 38, z: 335, label: 'GATE 6/6 · RWY 36', kind: 'ring' };
    rt.objectiveShort = 'RING 6/6';
    rt.rings.forEach((r, idx) => {
      r.group.visible = idx === 5;
      r.group.position.set(0, 38, 335);
      r.outerMat.color.setHex(0xffd275);
      r.outerMat.opacity = 0.92;
    });
    rt.radioText = 'VALVIK TWR 118.6 · Cormorant 48, wind 045 at 08 KT — final gate ahead, cleared visual RWY 36.';

    st.position.set(-28, 56, 488);
    st.yaw = 0.08;
    st.pitch = -0.04;
    st.roll = 0.28;
    st.airspeedKt = 128;
    st.groundSpeedKt = 125;
    st.vsiFpm = -210;
    st.altitudeFt = Math.round(st.position.y * 3.28084);
    st.aglFt = Math.round((st.position.y - 1) * 3.28084);
    st.headingDeg = 7;
    st.throttle = 0.78;
    st.flaps = 1;
    st.gearDown = false;
    st.fuelPct = 78;
    st.hullPct = 98;
    st.chtPct = 66;
    st.gLoad = 1.28;
    st.aileronCmd = 0.32;
    st.rpm = 2380;

    // Delicate curved wispy wingtip condensation threads curving gently with the bank turn (never a stiff seam!)
    const euler = new THREE.Euler(st.pitch, -st.yaw, -st.roll, 'YXZ');
    const q = new THREE.Quaternion().setFromEuler(euler);
    const aftDir = new THREE.Vector3(0, 0.08, 1).applyQuaternion(q).normalize();
    const curveLeft = new THREE.Vector3(-1, 0, 0).applyQuaternion(q).normalize();
    const tipCoords = [
      [-7.68, 2.02, 0.42],
      [7.68, 2.02, 0.42],
    ];
    for (const [tx, ty, tz] of tipCoords) {
      const start = new THREE.Vector3(tx, ty, tz).applyQuaternion(q).add(st.position);
      const pts = [];
      for (let k = 0; k < 10; k++) {
        pts.push(start.clone().addScaledVector(aftDir, k * 2.0).addScaledVector(curveLeft, k * k * 0.16));
      }
      fx.addVortexRibbon(pts, 0xf8fbff, 0.38);
    }

    setCameraMode('chase');
    return true;
  }

  if (shotName === 'cockpit') {
    // 2. Full 3D PBR-lit analog 6-pack + ILS MFD cockpit of V-48 CORMORANT on 2W/2R PAPI short final to Valvik RWY 36!
    loadSortie('harbor-mail', 'cormorant', { hideOverlay: true });
    const st = getFlightState();
    const rt = getMissionRuntime();
    for (let i = 0; i < 5; i++) rt.rings[i].passed = true;
    rt.completedObjectives = 5;
    rt.score = 2900;
    rt.elapsedSec = 89;
    rt.nextWaypoint = { x: 0, y: 24, z: 235, label: 'RWY 36 FINAL', kind: 'runway' };
    rt.objectiveShort = 'LAND RWY 36';
    rt.rings.forEach((r, idx) => {
      r.group.visible = idx === 5;
      r.group.position.set(0, 35, 330);
    });
    rt.radioText = 'VALVIK TWR 118.6 · Cormorant 48, wind 045 at 08 KT — two white, two red PAPI, cleared RWY 36.';

    st.position.set(0, 52, 505);
    st.yaw = 0.0;
    st.pitch = -0.022;
    st.roll = 0.0;
    st.airspeedKt = 96;
    st.groundSpeedKt = 93;
    st.vsiFpm = -260;
    st.altitudeFt = Math.round(st.position.y * 3.28084);
    st.aglFt = Math.round((st.position.y - 14) * 3.28084);
    st.headingDeg = 0;
    st.throttle = 0.46;
    st.flaps = 2;
    st.gearDown = true;
    st.fuelPct = 64;
    st.hullPct = 97;
    st.chtPct = 56;
    st.gLoad = 1.02;
    st.rpm = 1820;
    setCameraMode('cockpit');
    return true;
  }

  if (shotName === 'canyon') {
    // 3. Dramatic Alpine Dawn Canyon Supply Drop in V-48 CORMORANT: parachute crate, towering flare smoke, winding river, low fuel & high CHT!
    loadSortie('glacier-drop', 'cormorant', { hideOverlay: true });
    const st = getFlightState();
    const rt = getMissionRuntime();
    rt.drops[0].delivered = true;
    rt.completedObjectives = 1;
    rt.score = 1850;
    rt.elapsedSec = 84;
    rt.nextWaypoint = { x: -958, y: 38, z: -260, label: 'CANYON FLOOR STATION', kind: 'drop' };
    rt.objectiveShort = 'DROP 2/3';
    rt.radioText = 'CANYON OPS 122.4 · Cormorant 48, crate on target! Fuel 34%, CHT 86% — throttle back & RTB Valvik.';

    st.position.set(-922, 74, -124);
    st.yaw = -0.18;
    st.pitch = 0.02;
    st.roll = -0.3;
    st.airspeedKt = 114;
    st.groundSpeedKt = 110;
    st.vsiFpm = 160;
    st.altitudeFt = Math.round(st.position.y * 3.28084);
    st.aglFt = 178;
    st.headingDeg = 350;
    st.throttle = 0.9;
    st.boostActive = true;
    st.flaps = 1;
    st.gearDown = false;
    st.fuelPct = 34;
    st.hullPct = 78;
    st.chtPct = 86;
    st.gLoad = 1.54;
    st.rpm = 2860;

    const padPos = rt.drops[1].pos;
    const crate = fx.spawnParachuteCrate(
      new THREE.Vector3(padPos.x - 16, padPos.y + 34, padPos.z + 48),
      new THREE.Vector3(0, -4, 0)
    );
    crate.rotation.z = 0.1;
    for (let s = 0; s < 22; s++) {
      fx.emitSignalFlareSmoke(
        new THREE.Vector3(padPos.x - 4, padPos.y + 0.5, padPos.z + 4),
        s * 0.85
      );
    }

    const cEuler = new THREE.Euler(st.pitch, -st.yaw, -st.roll, 'YXZ');
    const cQ = new THREE.Quaternion().setFromEuler(cEuler);
    const cAft = new THREE.Vector3(0, -0.04, 1).applyQuaternion(cQ).normalize();
    const cRight = new THREE.Vector3(1, 0, 0).applyQuaternion(cQ).normalize();
    for (const [tx, ty, tz] of [[-7.68, 2.02, 0.42], [7.68, 2.02, 0.42]]) {
      const sPt = new THREE.Vector3(tx, ty, tz).applyQuaternion(cQ).add(st.position);
      const pts = [];
      for (let k = 0; k < 10; k++) {
        pts.push(sPt.clone().addScaledVector(cAft, k * 2.1).addScaledVector(cRight, k * k * 0.16));
      }
      fx.addVortexRibbon(pts, 0xfff2e0, 0.38);
    }

    setCameraMode('chase');
    return true;
  }

  if (shotName === 'debrief') {
    // 4. Scored landing debrief + Hangar (3 airframes) + 6-Mission Dispatch framing V-48 CORMORANT parked flush on RWY 36!
    loadSortie('harbor-mail', 'cormorant', { hideOverlay: false });
    const st = getFlightState();
    const rt = getMissionRuntime();
    st.position.set(1.5, 16.26, -18);
    st.yaw = 2.42; // Sunlit 3/4 front-starboard hero angle showing golden sun across satin ivory/cobalt hull, spinning twin props & T-tail!
    st.pitch = 0.01;
    st.roll = 0;
    st.airspeedKt = 0;
    st.groundSpeedKt = 0;
    st.onGround = true;
    st.gearDown = true;
    st.flaps = 1;
    st.throttle = 0.14;
    st.rpm = 880;
    st.fuelPct = 48;
    st.hullPct = 97;
    st.peakChtPct = 74;
    st.touchdownSinkFpm = -108;
    st.touchdownSpeedKt = 78;
    st.touchdownCenterlineM = 1.2;

    rt.completedObjectives = 6;
    rt.totalObjectives = 6;
    rt.elapsedSec = 98;
    rt.score = 2900;
    rt.finished = true;
    rt.debrief = {
      isCrash: false,
      rank: 'S',
      verdict: 'GREASER TOUCHDOWN (-108 FPM)',
      sinkText: '-108 FPM',
      centerText: '98% · 1.2 M',
      speedText: '78 KT',
      fuelHullText: '48% / 97%',
      chtText: '74% CHT',
      objText: '6/6 · 01:38',
      score: 5640,
      note: 'Textbook centerline flare on RWY 36 with disciplined throttle and fuel reserve.',
    };

    setCameraMode('orbit');
    openDebriefPanel(rt.debrief);
    return true;
  }

  return false;
}
