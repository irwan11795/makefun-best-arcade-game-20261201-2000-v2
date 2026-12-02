// input.js — keyboard only. SPACE stages/launches, ArrowUp or Shift shifts
// up a gear, N burns nitro, P pauses, R restarts. Keys are delivered to the
// handlers main.js wires up; repeats are ignored so one press is one action.

export function createInput(handlers) {
  const down = new Set();

  function onKeyDown(event) {
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'ArrowDown') {
      event.preventDefault();
    }
    if (event.repeat) return;
    down.add(code);
    if (code === 'Space' && handlers.onSpace) handlers.onSpace();
    else if ((code === 'ArrowUp' || code === 'ShiftLeft' || code === 'ShiftRight') && handlers.onShift) handlers.onShift();
    else if (code === 'KeyN' && handlers.onNitro) handlers.onNitro();
    else if (code === 'KeyP' && handlers.onPause) handlers.onPause();
    else if (code === 'KeyR' && handlers.onRestart) handlers.onRestart();
    else if (code === 'Enter' && handlers.onConfirm) handlers.onConfirm();
  }

  function onKeyUp(event) {
    down.delete(event.code);
    if (event.code === 'KeyN' && handlers.onNitroRelease) handlers.onNitroRelease();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    isDown(code) {
      return down.has(code);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    },
  };
}
