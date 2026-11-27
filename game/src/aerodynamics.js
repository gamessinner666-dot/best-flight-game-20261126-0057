// Aerodynamic bush-flight physics: AoA lift/stall curve, flap/gear drag, coordinated turns, crosswinds & ground effect.
import * as THREE from 'three';
import { RUNWAYS, sampleTerrainHeight } from './terrainWorld.js';

const KTS_PER_MPS = 1.943844;
const FT_PER_M = 3.28084;
const FPM_PER_MPS = 196.8504;

export function createFlightState(airframe, spawn) {
  const pos = new THREE.Vector3(spawn.x, spawn.y, spawn.z);
  const headingRad = ((spawn.headingDeg || 0) * Math.PI) / 180;
  const speedMps = (spawn.speedKt || 88) / KTS_PER_MPS;

  return {
    airframe,
    position: pos,
    velocity: new THREE.Vector3(
      Math.sin(headingRad) * speedMps,
      spawn.vy || 0,
      -Math.cos(headingRad) * speedMps
    ),
    pitch: ((spawn.pitchDeg || 0) * Math.PI) / 180,
    roll: ((spawn.rollDeg || 0) * Math.PI) / 180,
    yaw: headingRad, // 0 = -Z (North), +PI/2 = +X (East)
    pitchRate: 0,
    rollRate: 0,
    yawRate: 0,

    throttle: spawn.throttle ?? 0.72,
    flaps: spawn.flaps ?? 0,      // 0, 1 (15 deg), 2 (30 deg)
    gearDown: spawn.gearDown ?? false,
    brakes: false,
    boostActive: false,

    // Control surface deflections for visual articulation (-1..1)
    aileronCmd: 0,
    elevatorCmd: 0,
    rudderCmd: 0,

    // Derived flight telemetry
    airspeedKt: spawn.speedKt || 88,
    groundSpeedKt: spawn.speedKt || 88,
    altitudeFt: pos.y * FT_PER_M,
    aglFt: Math.max(0, (pos.y - sampleTerrainHeight(pos.x, pos.z)) * FT_PER_M),
    vsiFpm: (spawn.vy || 0) * FPM_PER_MPS,
    headingDeg: ((spawn.headingDeg || 0) % 360 + 360) % 360,
    aoaDeg: 2.0,
    gLoad: 1.0,
    slipBall: 0,
    stallWarning: false,
    overspeedWarning: false,

    // Ground & touchdown tracking
    onGround: Boolean(spawn.onGround),
    onRunway: null,
    crashed: false,
    crashReason: '',
    touchdownSinkFpm: 0,
    touchdownSpeedKt: 0,
    touchdownCenterlineM: 0,
    hasTouchedDown: false,
    stoppedOnRunway: false,

    // Systems state (updated by systems.js)
    fuelPct: spawn.fuelPct ?? 88,
    hullPct: 100,
    chtPct: spawn.chtPct ?? 58,
    peakChtPct: spawn.chtPct ?? 58,
    waterPct: 0,
    engineFailed: Boolean(spawn.engineFailed),
    zones: { engine: 100, wings: 100, gear: 100, hull: 100 },
    propAngle: 0,
    rpm: 2150,
    wheelSpin: 0,
  };
}

export function computeAeroForces(state, windVec) {
  const af = state.airframe;
  const forward = new THREE.Vector3(
    Math.sin(state.yaw) * Math.cos(state.pitch),
    Math.sin(state.pitch),
    -Math.cos(state.yaw) * Math.cos(state.pitch)
  ).normalize();

  const relVel = state.velocity.clone().sub(windVec);
  const speed = Math.max(0.1, relVel.length());
  const airspeedKt = speed * KTS_PER_MPS;

  // Angle of attack between aircraft nose and airflow vector
  const flowPitch = Math.asin(Math.max(-1, Math.min(1, relVel.y / speed)));
  const aoaRad = state.pitch - flowPitch;
  const aoaDeg = (aoaRad * 180) / Math.PI;

  const flapBonus = state.flaps * 0.26;
  const stallSpeedKt = af.stallKt * (1 - state.flaps * 0.11);
  const wingHealth = state.zones.wings / 100;

  // Realistic CL curve with smooth post-stall dropoff
  let cl = (0.34 + aoaDeg * 0.088 + flapBonus) * (0.75 + 0.25 * wingHealth);
  const stalled = !state.onGround && (aoaDeg > 16.5 || (airspeedKt < stallSpeedKt && state.aglFt > 12));
  if (stalled) {
    cl *= 0.56;
  }

  // Ground effect boost within 15 m of terrain
  const groundEffect = 1 + Math.max(0, 1 - state.aglFt / 45) * 0.16;
  const q = 0.5 * 1.225 * speed * speed;
  const wingArea = af.wingSpan * 1.68;
  const liftN = Math.max(-af.massKg * 14, Math.min(af.massKg * 38, q * wingArea * cl * 0.095 * groundEffect));

  // Parasite + induced + flap + gear drag
  const cd0 = 0.024 + state.flaps * 0.021 + (state.gearDown ? 0.015 : 0) + (1 - wingHealth) * 0.018;
  const cdInduced = 0.042 * cl * cl;
  const dragN = q * wingArea * (cd0 + cdInduced) * 0.092;

  // Effective engine thrust (scales with engine health, altitude air density, and emergency turboprop BOOST)
  const densityFactor = Math.max(0.55, 1 - state.position.y / 3200);
  const enginePower = state.engineFailed || state.fuelPct <= 0.05 ? 0 : (state.zones.engine / 100);
  const boostMult = state.boostActive ? 1.36 : 1.0;
  const thrustN = af.maxThrust * state.throttle * enginePower * densityFactor * boostMult;

  return { forward, relVel, speed, airspeedKt, aoaDeg, liftN, dragN, thrustN, stalled };
}

export function stepFlightPhysics(state, controls, weather, dt, onImpact) {
  if (state.crashed) {
    state.velocity.multiplyScalar(Math.max(0, 1 - dt * 2.5));
    return;
  }

  const af = state.airframe;

  // Throttle & Emergency Turboprop Overboost ([X]) control
  if (controls.throttleDelta !== 0) {
    state.throttle = Math.max(0, Math.min(1, state.throttle + controls.throttleDelta * dt * 0.65));
  }
  state.boostActive = Boolean(controls.boost && !state.engineFailed && state.fuelPct > 1 && state.chtPct < 96);
  if (state.engineFailed || state.fuelPct <= 0.05) {
    state.rpm = Math.max(0, state.rpm - dt * 1400);
  } else {
    const targetRpm = 780 + state.throttle * 1980 + (state.boostActive ? 380 : 0);
    state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 5);
  }
  state.propAngle += (state.rpm / 60) * Math.PI * 2 * dt;

  // Wind vector with subtle canyon gusting
  const gust = 1 + Math.sin(performance.now() * 0.0014 + state.position.z * 0.01) * 0.22;
  const windMps = ((weather.windKt || 6) * gust) / KTS_PER_MPS;
  const windRad = ((weather.windDirDeg || 45) * Math.PI) / 180;
  const windVec = new THREE.Vector3(Math.sin(windRad) * windMps, 0, -Math.cos(windRad) * windMps);

  // Mountain ridge updrafts in the western canyon
  if (state.position.x < -560 && state.aglFt < 420) {
    windVec.y = 1.6 * Math.sin(state.position.z * 0.008);
  }

  const aero = computeAeroForces(state, windVec);

  // Control authority scales smoothly with airspeed so controls feel alive at every speed
  const authority = Math.max(0.28, Math.min(1.18, aero.airspeedKt / (af.cruiseKt * 0.72)));
  state.aileronCmd = controls.roll;
  state.elevatorCmd = controls.pitch;
  state.rudderCmd = controls.yaw;

  // Rotational dynamics
  const targetRollRate = -controls.roll * af.rollRate * authority;
  const targetPitchRate = controls.pitch * af.pitchRate * authority;
  const bankTurnYaw = Math.sin(state.roll) * (0.62 * Math.min(1.2, aero.airspeedKt / 75));
  const targetYawRate = (controls.yaw * af.yawRate * (state.onGround ? 1.15 : 0.7)) - bankTurnYaw;

  state.rollRate += (targetRollRate - state.rollRate) * Math.min(1, dt * 8.5);
  state.pitchRate += (targetPitchRate - state.pitchRate) * Math.min(1, dt * 7.5);
  state.yawRate += (targetYawRate - state.yawRate) * Math.min(1, dt * 6.0);

  if (state.onGround) {
    state.roll *= Math.max(0, 1 - dt * 10);
    state.pitch = Math.max(-0.04, Math.min(0.24, state.pitch + state.pitchRate * dt * 0.65));
    state.yaw += controls.yaw * 0.82 * dt * Math.min(1, state.groundSpeedKt / 28);
  } else {
    state.roll = Math.max(-1.42, Math.min(1.42, state.roll + state.rollRate * dt));
    // Gentle dihedral roll stability when stick centered
    if (Math.abs(controls.roll) < 0.04) {
      state.roll *= Math.max(0, 1 - dt * 0.32);
    }
    state.pitch = Math.max(-0.92, Math.min(0.88, state.pitch + state.pitchRate * dt));
    if (aero.stalled) {
      // Natural stall nose-drop + subtle wing rock
      state.pitch -= 0.42 * dt;
      state.roll += Math.sin(performance.now() * 0.015) * 0.35 * dt;
    }
    state.yaw += state.yawRate * dt;
  }

  // Compute net linear acceleration
  const upAxis = new THREE.Vector3(
    Math.sin(state.roll) * Math.cos(state.yaw) - Math.sin(state.pitch) * Math.cos(state.roll) * Math.sin(state.yaw),
    Math.cos(state.roll) * Math.cos(state.pitch),
    Math.sin(state.roll) * Math.sin(state.yaw) + Math.sin(state.pitch) * Math.cos(state.roll) * Math.cos(state.yaw)
  ).normalize();

  const accel = new THREE.Vector3(0, -9.81, 0);
  accel.addScaledVector(aero.forward, aero.thrustN / af.massKg);
  accel.addScaledVector(upAxis, aero.liftN / af.massKg);
  accel.addScaledVector(aero.relVel.clone().normalize(), -aero.dragN / af.massKg);

  // Align velocity gently toward nose heading (weathercock directional stability)
  const desiredVel = aero.forward.clone().multiplyScalar(aero.speed);
  desiredVel.add(windVec);
  const alignRate = state.onGround ? 6.5 : 2.15;
  state.velocity.lerp(desiredVel, Math.min(1, dt * alignRate));
  state.velocity.addScaledVector(accel, dt);

  // Clamp extreme speeds
  const maxMps = (af.vneKt * 1.15) / KTS_PER_MPS;
  if (state.velocity.length() > maxMps) {
    state.velocity.setLength(maxMps);
  }

  state.position.addScaledVector(state.velocity, dt);

  // Keep inside archipelago airspace bounds
  state.position.x = Math.max(-2100, Math.min(2100, state.position.x));
  state.position.z = Math.max(-2100, Math.min(2100, state.position.z));
  state.position.y = Math.min(1450, state.position.y);

  // Telemetry update
  state.airspeedKt = aero.airspeedKt;
  state.groundSpeedKt = Math.hypot(state.velocity.x, state.velocity.z) * KTS_PER_MPS;
  state.altitudeFt = state.position.y * FT_PER_M;
  state.vsiFpm = state.velocity.y * FPM_PER_MPS;
  state.headingDeg = (((state.yaw * 180) / Math.PI) % 360 + 360) % 360;
  state.aoaDeg = aero.aoaDeg;
  state.gLoad = Math.max(-1.5, Math.min(6.5, (aero.liftN / (af.massKg * 9.81)) * Math.cos(state.roll * 0.25)));
  state.slipBall = Math.max(-1, Math.min(1, controls.yaw * 0.7 - Math.sin(state.roll) * 0.22));
  state.stallWarning = aero.stalled;
  state.overspeedWarning = aero.airspeedKt > af.vneKt;

  resolveGroundAndRunway(state, controls, dt, onImpact);
}

export function resolveGroundAndRunway(state, controls, dt, onImpact) {
  const groundH = sampleTerrainHeight(state.position.x, state.position.z);
  const surfaceY = Math.max(0, groundH);
  const gearHeight = state.gearDown ? 2.35 : 1.15;
  const aglM = state.position.y - surfaceY - gearHeight;
  state.aglFt = Math.max(0, aglM * FT_PER_M);

  // Check if over any runway
  let activeRunway = null;
  for (const rwy of RUNWAYS) {
    if (
      Math.abs(state.position.x - rwy.x) <= rwy.width * 0.5 + 4 &&
      Math.abs(state.position.z - rwy.z) <= rwy.length * 0.5 + 8
    ) {
      activeRunway = rwy;
      break;
    }
  }
  state.onRunway = activeRunway;

  if (aglM <= 0) {
    const impactSinkFpm = -state.velocity.y * FPM_PER_MPS;
    const isWater = groundH < 0.2;

    if (!state.onGround) {
      // First contact! Evaluate touchdown vs crash cleanly
      if (isWater) {
        state.crashed = true;
        state.crashReason = 'WATER DITCHING IMPACT';
        state.position.y = 0.8;
        onImpact('crash', { sinkFpm: impactSinkFpm, reason: state.crashReason });
        return;
      }

      if (!activeRunway && impactSinkFpm > 340) {
        state.crashed = true;
        state.crashReason = `TERRAIN IMPACT (${Math.round(impactSinkFpm)} FPM)`;
        state.position.y = surfaceY + 1.0;
        onImpact('crash', { sinkFpm: impactSinkFpm, reason: state.crashReason });
        return;
      }

      if (Math.abs(state.roll) > 0.42) {
        state.crashed = true;
        state.crashReason = 'WINGTIP GROUND STRIKE ON LANDING';
        state.position.y = surfaceY + 1.2;
        onImpact('crash', { sinkFpm: impactSinkFpm, reason: state.crashReason });
        return;
      }

      if (!state.gearDown) {
        state.crashed = true;
        state.crashReason = 'GEAR-UP BELLY LANDING';
        state.position.y = surfaceY + 1.1;
        onImpact('crash', { sinkFpm: impactSinkFpm, reason: state.crashReason });
        return;
      }

      if (impactSinkFpm > 680) {
        state.crashed = true;
        state.crashReason = `HARD IMPACT LANDING (-${Math.round(impactSinkFpm)} FPM)`;
        state.position.y = surfaceY + 1.4;
        onImpact('crash', { sinkFpm: impactSinkFpm, reason: state.crashReason });
        return;
      }

      // Valid touchdown!
      state.onGround = true;
      if (activeRunway) {
        state.hasTouchedDown = true;
        state.touchdownSinkFpm = -Math.round(Math.max(40, impactSinkFpm));
        state.touchdownSpeedKt = Math.round(state.airspeedKt);
        state.touchdownCenterlineM = Math.abs(state.position.x - activeRunway.x);
      }
      onImpact('touchdown', {
        sinkFpm: impactSinkFpm,
        onRunway: Boolean(activeRunway),
        hard: impactSinkFpm > 360,
      });
    }

    state.position.y = surfaceY + gearHeight;
    if (state.velocity.y < 0) state.velocity.y = 0;

    // Rolling resistance + wheel brakes
    const brakeDrag = controls.brakes ? 0.56 : 0.08;
    const offStripDrag = activeRunway ? 0 : 0.24;
    const horizFactor = Math.max(0, 1 - (brakeDrag + offStripDrag) * dt);
    state.velocity.x *= horizFactor;
    state.velocity.z *= horizFactor;
    state.wheelSpin += state.groundSpeedKt * dt * 0.35;

    // Complete stop on runway triggers sortie debrief
    if (activeRunway && state.hasTouchedDown && state.groundSpeedKt < 9 && state.throttle < 0.25) {
      state.stoppedOnRunway = true;
    }

    // Liftoff check
    if (state.airspeedKt > state.airframe.stallKt * 1.14 && state.pitch > 0.07) {
      state.onGround = false;
      state.velocity.y = Math.max(state.velocity.y, 2.2);
    }
  } else {
    state.onGround = false;
  }
}
