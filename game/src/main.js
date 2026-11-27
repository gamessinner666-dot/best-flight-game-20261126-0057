// Valvik Airmail main orchestrator: Three.js WebGL2 engine, simulation loop, hangar & mission dispatch UI.
import * as THREE from 'three';
import { AIRFRAMES, getAirframeSpec, getDefaultAirframeId } from './airframes.js';
import { MISSIONS, getMissionSpec, createMissionState, stepMissionProgress } from './missions.js';
import { buildFjordArchipelago, buildOceanSurface, buildAirfieldsAndLandmarks } from './terrainWorld.js';
import { createAtmosphericSky } from './atmosphereSky.js';
import { createFlightState, stepFlightPhysics } from './aerodynamics.js';
import { stepEngineAndFuel, applyZoneDamage } from './systems.js';
import { buildAircraftAssembly } from './aircraftModel.js';
import { buildCockpitInterior } from './cockpitRig.js';
import { createCameraRig } from './cameraRig.js';
import { createParticleFx } from './particlesFx.js';
import { renderAviationHud } from './hudCanvas.js';
import { createFlightAudio } from './audioEngine.js';
import { createFlightInput } from './input.js';
import { parseShotQuery, applyShotPreset } from './shots.js';

export function bootValvikAirmail() {
  const sceneCanvas = document.getElementById('scene-canvas');
  const hudCanvas = document.getElementById('hud-canvas');
  const hudCtx = hudCanvas.getContext('2d');

  // High-quality WebGL2 renderer with ACES Filmic tone mapping & soft directional shadows
  const renderer = new THREE.WebGLRenderer({
    canvas: sceneCanvas,
    antialias: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, 16 / 10, 0.25, 5600);

  // Build permanent fjord archipelago world, animated Fresnel ocean, sky, landmarks, cockpit & FX
  buildFjordArchipelago(scene);
  const ocean = buildOceanSurface(scene);
  const sky = createAtmosphericSky(scene);
  const landmarks = buildAirfieldsAndLandmarks(scene);
  const cockpit = buildCockpitInterior(scene);
  const fx = createParticleFx(scene);
  const cameraRig = createCameraRig(camera);
  const audio = createFlightAudio();

  // Game runtime state
  let selectedMissionId = MISSIONS[0].id;
  let selectedAirframeId = getDefaultAirframeId();
  let aircraftObj = null;
  let flightState = null;
  let missionRuntime = null;
  let overlayOpen = false;
  let shotFrozen = false;
  let simTime = 0;
  const bestScores = { 'harbor-mail': { rank: 'S', score: 5420 } };

  // DOM elements
  const overlayEl = document.getElementById('dispatch-overlay');
  const topControlsEl = document.getElementById('top-controls');
  const btnCamera = document.getElementById('btn-camera');
  const btnMouse = document.getElementById('btn-mouse');
  const btnAudio = document.getElementById('btn-audio');
  const btnDispatch = document.getElementById('btn-dispatch');
  const btnRetry = document.getElementById('btn-retry');
  const btnNext = document.getElementById('btn-next');
  const airframeContainer = document.getElementById('airframe-selector');
  const missionContainer = document.getElementById('mission-list');

  function resizeViewports() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    hudCanvas.width = Math.round(w * dpr);
    hudCanvas.height = Math.round(h * dpr);
    hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resizeViewports);
  resizeViewports();

  function syncTopButtons() {
    topControlsEl.classList.toggle('hidden', overlayOpen);
    btnCamera.textContent = `CAM: ${cameraRig.getMode().toUpperCase()} [C]`;
    btnAudio.textContent = `AUDIO: ${audio.isEnabled() ? 'ON' : 'OFF'} [M]`;
  }

  function renderHangarAndMissions() {
    airframeContainer.innerHTML = '';
    for (const af of AIRFRAMES) {
      const card = document.createElement('button');
      card.className = 'airframe-card' + (af.id === selectedAirframeId ? ' selected' : '');
      card.innerHTML = `<div class="airframe-code">${af.code}</div><div class="airframe-role">${af.badge}</div>`;
      card.onclick = () => {
        selectedAirframeId = af.id;
        renderHangarAndMissions();
        if (overlayOpen) {
          rebuildAircraftMesh(getAirframeSpec(selectedAirframeId));
        }
      };
      airframeContainer.appendChild(card);
    }

    missionContainer.innerHTML = '';
    for (const m of MISSIONS) {
      const best = bestScores[m.id];
      const item = document.createElement('div');
      item.className = 'mission-item' + (m.id === selectedMissionId ? ' active' : '');
      item.innerHTML = `
        <div class="mission-top">
          <div class="mission-name">${m.number} · ${m.title}</div>
          <div class="mission-tag">${m.tag}</div>
        </div>
        <div class="mission-desc">${m.desc}</div>
        <div class="mission-meta">
          <span>FUEL ${m.fuelStart}% · WIND ${m.windKt} KT</span>
          <span class="mission-best">${best ? `BEST ${best.rank} · ${best.score.toLocaleString()}` : 'READY'}</span>
        </div>
      `;
      item.onclick = () => {
        selectedMissionId = m.id;
        selectedAirframeId = m.defaultAirframe;
        renderHangarAndMissions();
      };
      missionContainer.appendChild(item);
    }
  }

  function rebuildAircraftMesh(spec) {
    if (aircraftObj) {
      scene.remove(aircraftObj.root);
    }
    aircraftObj = buildAircraftAssembly(spec);
    scene.add(aircraftObj.root);
  }

  function openDebriefPanel(debrief) {
    overlayOpen = true;
    overlayEl.classList.remove('hidden');

    const m = missionRuntime.mission;
    const af = flightState.airframe;
    const rankEl = document.getElementById('debrief-rank');
    const verdictEl = document.getElementById('debrief-verdict');

    document.getElementById('debrief-kicker').textContent = debrief.isCrash
      ? 'VALVIK AIRMAIL // INCIDENT REPORT'
      : 'VALVIK AIRMAIL // SORTIE DEBRIEF';
    document.getElementById('debrief-title').textContent = m.title;
    document.getElementById('debrief-subtitle').textContent = `${af.code} · ${missionRuntime.targetRunway.name} ${missionRuntime.targetRunway.rwyCode}`;

    rankEl.textContent = debrief.rank;
    rankEl.classList.toggle('incident', debrief.isCrash);
    verdictEl.textContent = debrief.verdict;
    verdictEl.classList.toggle('incident', debrief.isCrash);

    document.getElementById('m-sink').textContent = debrief.sinkText;
    document.getElementById('m-center').textContent = debrief.centerText;
    document.getElementById('m-speed').textContent = debrief.speedText;
    document.getElementById('m-fuel-hull').textContent = debrief.fuelHullText;
    document.getElementById('m-cht').textContent = debrief.chtText;
    document.getElementById('m-obj').textContent = debrief.objText;
    document.getElementById('m-score').textContent = debrief.score.toLocaleString();
    document.getElementById('debrief-note').textContent = debrief.note;

    if (!debrief.isCrash) {
      const prev = bestScores[m.id];
      if (!prev || debrief.score > prev.score) {
        bestScores[m.id] = { rank: debrief.rank, score: debrief.score };
      }
    }
    renderHangarAndMissions();
    syncTopButtons();
  }

  function loadSortie(missionId, airframeId, opts = {}) {
    selectedMissionId = missionId;
    selectedAirframeId = airframeId || getMissionSpec(missionId).defaultAirframe;

    const mission = getMissionSpec(selectedMissionId);
    const airframe = getAirframeSpec(selectedAirframeId);

    if (missionRuntime) missionRuntime.dispose();
    fx.clear();

    sky.applyMissionLighting(mission.weather, ocean.uniforms);
    rebuildAircraftMesh(airframe);

    flightState = createFlightState(airframe, {
      ...mission.spawn,
      fuelPct: mission.fuelStart,
    });
    missionRuntime = createMissionState(scene, mission);

    overlayOpen = !opts.hideOverlay;
    overlayEl.classList.toggle('hidden', !overlayOpen);
    cameraRig.setMode('chase');
    cameraRig.snapToState(flightState);
    renderHangarAndMissions();
    syncTopButtons();
  }

  const input = createFlightInput(sceneCanvas, {
    onUserInteract() {
      audio.unlock();
    },
    onToggleFlaps() {
      if (!flightState || overlayOpen) return;
      flightState.flaps = (flightState.flaps + 1) % 3;
    },
    onToggleGear() {
      if (!flightState || overlayOpen) return;
      flightState.gearDown = !flightState.gearDown;
    },
    onCycleCamera() {
      if (overlayOpen) return;
      cameraRig.cycleMode();
      syncTopButtons();
    },
    onToggleAudio() {
      audio.toggle();
      syncTopButtons();
    },
    onRestart() {
      loadSortie(selectedMissionId, selectedAirframeId, { hideOverlay: true });
    },
    onToggleDispatch() {
      if (!missionRuntime) return;
      if (overlayOpen) {
        overlayOpen = false;
        overlayEl.classList.add('hidden');
        cameraRig.setMode('chase');
      } else {
        openDebriefPanel({
          isCrash: false,
          rank: bestScores[selectedMissionId]?.rank || '—',
          verdict: 'FLIGHT PAUSED // READY FOR DISPATCH',
          sinkText: `${Math.round(flightState.vsiFpm)} FPM`,
          centerText: `AGL ${Math.round(flightState.aglFt)} FT`,
          speedText: `${Math.round(flightState.airspeedKt)} KT`,
          fuelHullText: `${Math.round(flightState.fuelPct)}% / ${Math.round(flightState.hullPct)}%`,
          chtText: `${Math.round(flightState.chtPct)}% CHT`,
          objText: `${missionRuntime.completedObjectives}/${missionRuntime.totalObjectives}`,
          score: missionRuntime.score,
          note: 'Select any airframe and sortie from Dispatch, or press [ENTER] to launch.',
        });
      }
      syncTopButtons();
    },
    onConfirmLaunch() {
      if (overlayOpen) {
        loadSortie(selectedMissionId, selectedAirframeId, { hideOverlay: true });
      }
    },
    onMouseYokeChange(active) {
      btnMouse.textContent = `YOKE: ${active ? 'MOUSE' : 'KEYS'} [Y]`;
    },
  });

  btnCamera.onclick = () => {
    cameraRig.cycleMode();
    syncTopButtons();
  };
  btnMouse.onclick = () => {
    const active = input.toggleMouseYoke();
    btnMouse.textContent = `YOKE: ${active ? 'MOUSE' : 'KEYS'} [Y]`;
  };
  btnAudio.onclick = () => {
    audio.toggle();
    syncTopButtons();
  };
  btnDispatch.onclick = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Tab' }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Tab' }));
  };
  btnRetry.onclick = () => loadSortie(selectedMissionId, selectedAirframeId, { hideOverlay: true });
  btnNext.onclick = () => loadSortie(selectedMissionId, selectedAirframeId, { hideOverlay: true });

  // Apply deterministic screenshot preset if ?shot=... is present; otherwise launch straight into live flight!
  const shotName = parseShotQuery();
  if (shotName) {
    shotFrozen = applyShotPreset(shotName, {
      loadSortie,
      setCameraMode: (m) => {
        cameraRig.setMode(m);
        syncTopButtons();
      },
      openDebriefPanel,
      fx,
      getFlightState: () => flightState,
      getMissionRuntime: () => missionRuntime,
    });
  } else {
    loadSortie(MISSIONS[0].id, AIRFRAMES[0].id, { hideOverlay: true });
  }

  function syncAircraftTransform() {
    if (!aircraftObj || !flightState) return;
    aircraftObj.root.position.copy(flightState.position);
    const euler = new THREE.Euler(flightState.pitch, -flightState.yaw, -flightState.roll, 'YXZ');
    aircraftObj.root.quaternion.setFromEuler(euler);
    aircraftObj.root.visible = cameraRig.getMode() !== 'cockpit';
    aircraftObj.updateControlSurfaces(flightState);
    aircraftObj.updatePropellersAndLights(flightState, simTime);
  }

  let prevMs = performance.now();
  function stepGameFrame(nowMs) {
    requestAnimationFrame(stepGameFrame);
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
    prevMs = nowMs;

    if (!shotFrozen && !overlayOpen && flightState && missionRuntime) {
      simTime += dt;
      const controls = input.readControlInputs();
      stepFlightPhysics(flightState, controls, missionRuntime.weather, dt, (eventType, info) => {
        if (eventType === 'touchdown') {
          audio.playEventSound('touchdown');
          fx.emitTouchdownPuff(flightState.position);
          if (info.hard) {
            applyZoneDamage(flightState, 'gear', 22);
            applyZoneDamage(flightState, 'hull', 14);
          }
        } else if (eventType === 'crash') {
          audio.playEventSound('crash');
          applyZoneDamage(flightState, 'hull', 85);
          fx.emitEngineSmokeAndFire(flightState.position, true);
          cameraRig.setMode('orbit');
        }
      });
      stepEngineAndFuel(flightState, dt);
      stepMissionProgress(missionRuntime, flightState, dt, simTime, fx, audio, controls.actionPressed);
      audio.updatePropAndWindAudio(flightState, dt);

      // Wingtip condensation vortices in banked high-G turns & engine heat smoke
      if (!flightState.onGround && Math.abs(flightState.roll) > 0.32 && Math.random() < dt * 28) {
        const lTip = aircraftObj.leftTipOffset.clone().applyMatrix4(aircraftObj.root.matrixWorld);
        const rTip = aircraftObj.rightTipOffset.clone().applyMatrix4(aircraftObj.root.matrixWorld);
        fx.emitWingtipVortex(lTip, flightState.velocity);
        fx.emitWingtipVortex(rTip, flightState.velocity);
      }
      if ((flightState.chtPct > 84 || flightState.zones.engine < 50 || flightState.crashed) && Math.random() < dt * 16) {
        fx.emitEngineSmokeAndFire(flightState.position, flightState.crashed);
      }

      if (missionRuntime.finished && missionRuntime.debrief && !overlayOpen) {
        cameraRig.setMode('orbit');
        openDebriefPanel(missionRuntime.debrief);
      }

      fx.update(dt);
    } else if (shotFrozen) {
      simTime = 12.4;
      cameraRig.snapToState(flightState);
    }

    syncAircraftTransform();
    cameraRig.update(flightState, dt, simTime);
    ocean.uniforms.uTime.value = simTime;
    sky.updateWeatherEffects(dt, simTime, flightState.position);
    landmarks.updateLandmarks(
      dt,
      simTime,
      flightState.position,
      (missionRuntime.weather.windDirDeg * Math.PI) / 180,
      missionRuntime.weather.windKt
    );
    cockpit.updateCockpitRig(flightState, missionRuntime, cameraRig.getMode() === 'cockpit', simTime);

    renderer.render(scene, camera);
    renderAviationHud(
      hudCtx,
      window.innerWidth,
      window.innerHeight,
      flightState,
      missionRuntime,
      camera,
      cameraRig.getMode(),
      overlayOpen
    );
  }

  requestAnimationFrame(stepGameFrame);
}

bootValvikAirmail();
