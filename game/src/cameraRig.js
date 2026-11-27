// Smooth speed-aware chase camera, stabilized 3D cockpit camera, and debrief runway orbit camera.
import * as THREE from 'three';

export function createCameraRig(camera) {
  let mode = 'chase'; // 'chase' | 'cockpit' | 'orbit'
  const smoothPos = new THREE.Vector3();
  const smoothLook = new THREE.Vector3();
  let initialized = false;

  return {
    getMode() {
      return mode;
    },
    setMode(nextMode) {
      mode = nextMode;
      initialized = false;
    },
    cycleMode() {
      mode = mode === 'chase' ? 'cockpit' : 'chase';
      initialized = false;
      return mode;
    },
    snapToState(state) {
      initialized = false;
      this.update(state, 0.016, 0);
    },
    update(state, dt, timeSec) {
      if (mode === 'cockpit') {
        updateCockpitCamera(camera, state, dt);
      } else if (mode === 'orbit') {
        updateDebriefOrbitCamera(camera, state, timeSec);
      } else {
        updateChaseCamera(camera, state, dt, smoothPos, smoothLook, !initialized);
      }
      initialized = true;
    },
  };
}

export function updateChaseCamera(camera, state, dt, smoothPos, smoothLook, snap) {
  const euler = new THREE.Euler(state.pitch * 0.55, -state.yaw, 0, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(euler);

  // Dynamic 3/4 rear-over-shoulder chase offset: showcases sleek fuselage/wings/props while keeping runway & ring 100% clear!
  const bankSideOffset = Math.sin(state.roll) * 6.8;
  const backOffset = new THREE.Vector3(bankSideOffset, 5.4, 15.8).applyQuaternion(q);
  const targetCamPos = state.position.clone().add(backOffset);

  // Look smoothly ahead toward the horizon/runway center
  const lookAhead = new THREE.Vector3(bankSideOffset * 1.1, 0.4, -38).applyQuaternion(q);
  const targetLook = state.position.clone().add(lookAhead);

  if (snap) {
    smoothPos.copy(targetCamPos);
    smoothLook.copy(targetLook);
  } else {
    const kPos = Math.min(1, dt * 6.8);
    const kLook = Math.min(1, dt * 9.2);
    smoothPos.lerp(targetCamPos, kPos);
    smoothLook.lerp(targetLook, kLook);
  }

  // Dynamic FOV breathes subtly with airspeed for exhilarating sense of speed
  const desiredFov = 54 + Math.max(0, Math.min(12, (state.airspeedKt - 60) * 0.11));
  if (Math.abs(camera.fov - desiredFov) > 0.05) {
    camera.fov += (desiredFov - camera.fov) * Math.min(1, dt * 4);
    camera.updateProjectionMatrix();
  }

  camera.position.copy(smoothPos);
  camera.lookAt(smoothLook);
  // Subtle horizon roll follow (18%) keeps turns cinematic without fighting the pilot
  camera.rotateZ(-state.roll * 0.18);
}

export function updateCockpitCamera(camera, state, dt) {
  const euler = new THREE.Euler(state.pitch, -state.yaw, -state.roll, 'YXZ');
  const q = new THREE.Quaternion().setFromEuler(euler);

  // Pilot eye seated cleanly so panoramic windscreen occupies top 52% and full 6-pack + MFD fill bottom 48%
  const eyeLocal = new THREE.Vector3(0, 0.24, 0.34);
  const worldEye = state.position.clone().add(eyeLocal.applyQuaternion(q));

  camera.fov = 60;
  camera.updateProjectionMatrix();
  camera.position.copy(worldEye);
  camera.quaternion.copy(q);
  camera.rotateX(-0.18);
}

export function updateDebriefOrbitCamera(camera, state, timeSec) {
  const angle = -0.34 + Math.sin(timeSec * 0.25) * 0.06;
  const dist = 29.0;
  const cx = state.position.x + Math.sin(angle) * dist;
  const cz = state.position.z + Math.cos(angle) * dist;
  const cy = state.position.y + 5.6;

  camera.fov = 42;
  camera.updateProjectionMatrix();
  camera.position.set(cx, cy, cz);
  camera.lookAt(state.position.x + 1.0, state.position.y + 1.8, state.position.z - 2.0);
}
