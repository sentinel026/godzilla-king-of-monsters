// Lógica del juego: aquí no se dibuja nada
const Game = (() => {
  const state = {
    frame:0, x:100, vx:0, dir:1, walk:0, cam:0, shake:0, attack:0, breath:0, beamLen:0, breathWait:0, percent:0,
    buildings: [[280,64,120],[390,72,150],[508,64,104],[620,56,140],[724,72,116],[844,64,156]]
      .map(([x,w,h]) => ({x,w,h,hp:3}))
  };
  const totalHp = state.buildings.length * 3;
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));

  // Primer edificio en pie delante del monstruo, dentro del alcance
  function target(minFar, maxNear) {
    const s = state;
    const near = b => s.dir > 0 ? b.x - s.x : s.x - (b.x + b.w);
    return s.buildings
      .filter(b => b.hp > 0 && near(b) < maxNear && near(b) + b.w > minFar)
      .sort((a,b) => near(a) - near(b))[0];
  }
  function move(keys) {
    const s = state;
    const busy = s.attack || s.breath; // quieto mientras ataca
    if (busy) s.vx = 0;
    const want = busy ? 0 : (keys.right - keys.left);
    if (want) s.dir = want;
    s.vx += clamp(want * CONFIG.SPEED - s.vx, -CONFIG.ACCEL, CONFIG.ACCEL);
    let nx = clamp(s.x + s.vx, 55, CONFIG.WORLD_W - 55);
    // Los edificios en pie bloquean el paso
    for (const b of s.buildings) {
      if (b.hp <= 0) continue;
      if (s.vx > 0 && b.x >= s.x) nx = Math.min(nx, Math.max(s.x, b.x - CONFIG.FRONT));
      if (s.vx < 0 && b.x + b.w <= s.x) nx = Math.max(nx, Math.min(s.x, b.x + b.w + CONFIG.FRONT));
    }
    s.walk = Math.abs(nx - s.x) > 0.1 ? s.walk + 1 : 0;
    s.x = nx;
  }
  function update(keys) {
    const s = state;
    s.frame++;
    if (s.breathWait > 0) s.breathWait--;
    // attack y breath cuentan los pasos desde que empezó la animación (0 = parado)
    if (s.attack && ++s.attack > CONFIG.HIT_TIME) s.attack = 0;
    if (s.breath && ++s.breath > CONFIG.BREATH_END) s.breath = 0;
    if (!s.attack && !s.breath) {
      if (keys.hit) s.attack = 1;
      else if (keys.breath && !s.breathWait) { s.breath = 1; s.breathWait = CONFIG.BREATH_COOLDOWN; }
    }
    move(keys);
    if (s.attack === CONFIG.HIT_AT) { // el daño llega con la garra
      const b = target(20, CONFIG.HIT_REACH);
      if (b) { b.hp--; s.shake = 3; }
    }
    if (s.breath === CONFIG.BREATH_FIRE) {
      const b = target(35, CONFIG.BEAM_START + CONFIG.BEAM_LEN);
      s.beamLen = CONFIG.BEAM_LEN;
      if (b) {
        const near = s.dir > 0 ? b.x - s.x : s.x - (b.x + b.w);
        s.beamLen = Math.max(60, near - CONFIG.BEAM_START + 6); // el rayo se detiene en el edificio
        b.hp = 0; s.shake = 7;
      }
    }
    const lost = s.buildings.reduce((n,b) => n + 3 - Math.max(0,b.hp), 0);
    s.percent = Math.round(lost * 100 / totalHp);
    s.shake = s.shake < 0.3 ? 0 : s.shake * 0.82;
    const camTarget = s.x - (s.dir > 0 ? 170 : 310); // la cámara mira hacia delante
    s.cam = clamp(s.cam + (camTarget - s.cam) * 0.08, 0, CONFIG.WORLD_W - CONFIG.VIEW_W);
  }
  return {state, update};
})();
