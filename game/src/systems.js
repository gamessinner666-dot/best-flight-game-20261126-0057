// Aircraft systems: fuel burn, cylinder head temperature (CHT), multi-zone airframe damage, and warnings.

export function stepEngineAndFuel(state, dt) {
  if (state.crashed) return;
  const af = state.airframe;

  // Throttle-linked fuel burn (high power & BOOST burn disproportionately more fuel -> rewards throttle discipline)
  if (!state.engineFailed && state.fuelPct > 0) {
    const powerFactor = (0.24 + Math.pow(state.throttle, 1.85) * 1.45) * (state.boostActive ? 1.65 : 1.0);
    const burnPctPerSec = (af.burnRateBase * powerFactor) / (af.fuelCapacityL / 180);
    state.fuelPct = Math.max(0, state.fuelPct - burnPctPerSec * dt);
    if (state.fuelPct <= 0.01) {
      state.engineFailed = true;
    }
  }

  // Cylinder Head Temperature (CHT): running > 85% throttle or BOOST heats rapidly; airflow cools
  const airflowCool = Math.min(1.4, state.airspeedKt / 95) * 0.42;
  const targetCht = state.engineFailed
    ? 22
    : 34 + state.throttle * 68 * af.chtHeatRate + (state.boostActive ? 26 : 0) - airflowCool * 16;
  const chtRate = targetCht > state.chtPct ? 0.24 : 0.38;
  state.chtPct += (targetCht - state.chtPct) * Math.min(1, dt * chtRate);
  state.chtPct = Math.max(18, Math.min(100, state.chtPct));
  if (state.chtPct > state.peakChtPct) {
    state.peakChtPct = state.chtPct;
  }

  // Sustained redline CHT (> 90%) slowly degrades engine health
  if (state.chtPct > 90 && !state.engineFailed) {
    applyZoneDamage(state, 'engine', dt * 3.4);
  }

  // Excessive G-load (> 4.2G) or overspeed damages wings
  if (Math.abs(state.gLoad) > 4.2) {
    applyZoneDamage(state, 'wings', (Math.abs(state.gLoad) - 4.2) * dt * 5.2);
  }
  if (state.overspeedWarning) {
    applyZoneDamage(state, 'wings', dt * 4.5);
  }
}

export function applyZoneDamage(state, zone, amount) {
  if (!(zone in state.zones)) return;
  state.zones[zone] = Math.max(0, state.zones[zone] - amount);
  const z = state.zones;
  state.hullPct = Math.round(z.engine * 0.28 + z.wings * 0.3 + z.gear * 0.17 + z.hull * 0.25);
  if (z.engine <= 10) {
    state.engineFailed = true;
  }
}

export function triggerEngineFailure(state) {
  state.engineFailed = true;
  state.zones.engine = Math.min(state.zones.engine, 18);
  state.hullPct = Math.round(
    state.zones.engine * 0.28 +
    state.zones.wings * 0.3 +
    state.zones.gear * 0.17 +
    state.zones.hull * 0.25
  );
}

export function computeMasterWarnings(state) {
  const alerts = [];
  if (state.stallWarning) alerts.push({ code: 'STALL', level: 'crit' });
  if (state.engineFailed) alerts.push({ code: 'ENG OUT', level: 'crit' });
  if (state.fuelPct < 22) alerts.push({ code: 'LOW FUEL', level: state.fuelPct < 10 ? 'crit' : 'warn' });
  if (state.chtPct > 84) alerts.push({ code: 'HIGH CHT', level: state.chtPct > 92 ? 'crit' : 'warn' });
  if (state.overspeedWarning) alerts.push({ code: 'VNE OVRSPD', level: 'crit' });
  if (state.aglFt < 180 && !state.gearDown && !state.onGround && state.vsiFpm < -250) {
    alerts.push({ code: 'GEAR UP', level: 'warn' });
  }
  return alerts;
}
