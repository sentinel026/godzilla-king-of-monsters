// Bucle principal: la lógica va siempre a 60 pasos/s, sea cual sea la pantalla
const STEP = 1000/60;
let last = performance.now(), pending = 0;
function loop(now) {
  pending += Math.max(0, Math.min(now - last, 100));
  last = now;
  while (pending >= STEP) { Game.update(Input.keys); pending -= STEP; }
  Render.draw(Game.state);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
