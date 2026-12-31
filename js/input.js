// Une teclado y pantalla táctil en un solo objeto: Input.keys
const Input = (() => {
  const keys = {left:false, right:false, hit:false, breath:false, up:false, down:false};
  const keyboard = new Set(), fingers = new Map(); // dedo -> acción
  const MAP = {ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down', ' ':'hit', x:'breath', X:'breath'};
  const buttons = document.querySelectorAll('.btn');

  function refresh() {
    const touched = [...fingers.values()];
    for (const k in keys) keys[k] = keyboard.has(k) || touched.includes(k);
    buttons.forEach(b => b.classList.toggle('down', keys[b.dataset.key]));
  }
  // Qué botón hay debajo del dedo (permite deslizar de ◀ a ▶)
  const actionAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.btn')?.dataset.key;

  document.querySelector('.controls').addEventListener('pointerdown', e => {
    e.preventDefault(); fingers.set(e.pointerId, actionAt(e)); refresh();
  });
  addEventListener('pointermove', e => {
    if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, actionAt(e)); refresh(); }
  });
  ['pointerup','pointercancel'].forEach(t => addEventListener(t, e => { fingers.delete(e.pointerId); refresh(); }));
  addEventListener('keydown', e => { const k = MAP[e.key]; if (k) { e.preventDefault(); keyboard.add(k); refresh(); } });
  addEventListener('keyup', e => { const k = MAP[e.key]; if (k) { keyboard.delete(k); refresh(); } });
  // Si cambias de app, se sueltan todos los botones
  addEventListener('blur', () => { keyboard.clear(); fingers.clear(); refresh(); });
  addEventListener('contextmenu', e => e.preventDefault());
  // Un toque en la pantalla del juego (o Enter) pasa de menú o de texto
  let tapped = false;
  document.getElementById('screen').addEventListener('pointerup', () => tapped = true);
  addEventListener('keydown', e => { if (e.key === 'Enter') tapped = true; });
  return {keys, takeTap() { const t = tapped; tapped = false; return t; }};
})();
