// Responsive keyboard + optional mouse-yoke flight controls with edge-triggered discrete actions.

export function createFlightInput(canvasEl, callbacks) {
  const keys = new Set();
  let mouseYoke = false;
  let mouseX = 0;
  let mouseY = 0;
  let pendingAction = false;

  function onKeyDown(e) {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      if (code === 'KeyF') callbacks.onToggleFlaps();
      if (code === 'KeyG') callbacks.onToggleGear();
      if (code === 'KeyC') callbacks.onCycleCamera();
      if (code === 'KeyM') callbacks.onToggleAudio();
      if (code === 'KeyR') callbacks.onRestart();
      if (code === 'Tab' || code === 'Escape') callbacks.onToggleDispatch();
      if (code === 'Enter') callbacks.onConfirmLaunch();
      if (code === 'KeyY') {
        mouseYoke = !mouseYoke;
        callbacks.onMouseYokeChange(mouseYoke);
      }
      if (code === 'Space') pendingAction = true;
    }
    keys.add(code);
    callbacks.onUserInteract();
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onMouseMove(e) {
    if (!mouseYoke) return;
    const rect = canvasEl.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    mouseX = Math.max(-1, Math.min(1, nx));
    mouseY = Math.max(-1, Math.min(1, ny));
  }

  function onMouseDown() {
    callbacks.onUserInteract();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  canvasEl.addEventListener('mousedown', onMouseDown);

  return {
    toggleMouseYoke() {
      mouseYoke = !mouseYoke;
      return mouseYoke;
    },
    isMouseYoke() {
      return mouseYoke;
    },
    readControlInputs() {
      let pitch = 0;
      let roll = 0;
      let yaw = 0;
      let throttleDelta = 0;

      if (keys.has('KeyS') || keys.has('ArrowDown')) pitch += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) pitch -= 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) roll -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) roll += 1;
      if (keys.has('KeyQ')) yaw -= 1;
      if (keys.has('KeyE')) yaw += 1;
      if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('Equal')) throttleDelta += 1;
      if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('Minus')) throttleDelta -= 1;

      if (mouseYoke && pitch === 0 && roll === 0) {
        roll = Math.abs(mouseX) < 0.08 ? 0 : mouseX;
        pitch = Math.abs(mouseY) < 0.08 ? 0 : mouseY;
      }

      const actionPressed = pendingAction;
      pendingAction = false;

      return {
        pitch,
        roll,
        yaw,
        throttleDelta,
        brakes: keys.has('KeyB'),
        boost: keys.has('KeyX'),
        actionPressed,
      };
    },
  };
}
