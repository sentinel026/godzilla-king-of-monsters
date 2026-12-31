// Lógica del juego: aquí no se dibuja nada
const Game = (() => {
  const C = CONFIG, G = C.GROUND_Y;
  const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
  const rnd = (a,b) => a + Math.random()*(b-a);
  const state = {};
  function reset() {
    Object.assign(state, {mode:'menu', page:0, wait:0, prevHit:false, bossMode:false, boss:null, warn:0, time:0, bossScore:0, bonus:0, energy:100, crouch:false, jy:0, vj:0, jet:0, upPrev:false, aim:0, beam:null, beamHit:false, items:[], itemWait:420, frame:0, x:100, vx:0, dir:1, walk:0, cam:0, shake:0, attack:0, breath:0, beamLen:0, breathWait:0, percent:0,
      hp:C.HP, hurt:0, safe:0, calm:0, healing:false, dead:0, tanks:[], helis:[], shots:[], fx:[], score:0, combo:0, comboTime:0, pops:[], bits:[], puffs:[], events:[], tankWait:180, heliWait:420,
      buildings: [[280,64,120,'#4a5886'],[390,72,150,'#7e466c'],[508,64,104,'#3a7074'],[620,56,140,'#3e608c'],[724,72,116,'#966454'],[844,64,156,'#605c7e'],
        [960,64,120,'#4a5886'],[1070,72,150,'#7e466c'],[1180,64,104,'#3a7074'],[1290,56,140,'#3e608c']]
        .map(([x,w,h,color]) => ({x,w,h,color,hp:3,fall:0,smoke:0}))});
  }
  const boom = (x,y,big) => { state.fx.push({x,y,big,t:0}); };
  const puff = (x,y,r,max) => state.puffs.push({x,y,r,max,t:0,vy:rnd(.2,.6)});
  // Puntos: destruir varias cosas seguidas multiplica (hasta x5)
  function points(n, x, y) {
    const s = state, big = n >= 300;
    if (big) { s.combo = s.comboTime > 0 ? Math.min(5, s.combo + 1) : 1; s.comboTime = 180; }
    const v = n * (big ? s.combo : 1);
    s.score += v; s.pops.push({x, y, v, combo: big ? s.combo : 1, t:0});
  }
  function crack(b, dmg) { // daña un edificio; a 0 se derrumba
    const s = state;
    b.hp = Math.max(0, b.hp - dmg);
    for (let i = 0; i < (b.hp ? 12 : 45); i++)
      s.bits.push({x:b.x + rnd(0,b.w), y:G - rnd(10,b.h*.9), vx:rnd(-2,2), vy:rnd(-3,.5), life:rnd(40,90), color:b.color, big:Math.random() < .3});
    points(b.hp ? 100 : 1000, b.x + b.w/2, G - b.h*.6);
    s.shake = Math.max(s.shake, b.hp ? 3 : 9);
    s.events.push(b.hp ? 'golpe' : 'derrumbe');
    if (!b.hp) { b.fall = 1; b.smoke = 240; }
  }
  function destroy(list, hit, pts) {
    return list.filter(e => {
      if (!hit(e)) return true;
      const y = e.y ?? G - 12;
      boom(e.x, y, pts > 0);
      if (pts) { points(pts, e.x, y - 20); state.events.push('explosion'); }
      return false;
    });
  }
  function effects() {
    const s = state;
    if (s.comboTime > 0) s.comboTime--;
    s.pops = s.pops.filter(p => ++p.t < 50);
    s.bits = s.bits.filter(p => {
      p.vy += .13; p.x += p.vx; p.y += p.vy;
      if (p.y > G) { p.y = G; p.vy *= -.35; p.vx *= .6; }
      return --p.life > 0;
    });
    s.puffs = s.puffs.filter(p => { p.y -= p.vy; p.r += .2; return ++p.t < p.max; });
    for (const b of s.buildings) {
      if (b.fall) {
        s.shake = Math.max(s.shake, 3);
        if (b.fall % 3 === 0) puff(b.x + rnd(-8, b.w + 8), G - rnd(2,16), 7, 40);
        if (++b.fall > C.FALL_TIME) b.fall = 0;
      }
      if (b.smoke > 0 && --b.smoke % 14 === 0) puff(b.x + rnd(10, b.w - 10), G - 14, 3, 70);
    }
  }

  // Primer edificio en pie delante del monstruo, dentro del alcance
  function target(minFar, maxNear) {
    const s = state, near = b => s.dir > 0 ? b.x - s.x : s.x - (b.x + b.w);
    return s.buildings.filter(b => b.hp > 0 && near(b) < maxNear && near(b) + b.w > minFar).sort((a,b) => near(a) - near(b))[0];
  }
  function move(keys) {
    const s = state, busy = s.breath || s.hurt || s.crouch || (s.attack && !s.jy);
    if (busy) s.vx = 0;
    const want = busy ? 0 : (keys.right - keys.left);
    if (want) s.dir = want;
    s.vx += clamp(want * C.SPEED - s.vx, -C.ACCEL, C.ACCEL);
    let nx = clamp(s.x + s.vx, 55, C.WORLD_W - 55);
    for (const b of s.buildings) { // los edificios en pie bloquean el paso
      if (b.hp <= 0) continue;
      if (s.vx > 0 && b.x >= s.x) nx = Math.min(nx, Math.max(s.x, b.x - C.FRONT));
      if (s.vx < 0 && b.x + b.w <= s.x) nx = Math.max(nx, Math.min(s.x, b.x + b.w + C.FRONT));
    }
    if (s.boss && s.boss.hp > 0) { // el jefe también bloquea
      const gap = HALF + C.FRONT, b = s.boss;
      nx = b.x > s.x ? Math.min(nx, Math.max(s.x, b.x - gap)) : Math.max(nx, Math.min(s.x, b.x + gap));
    }
    s.walk = Math.abs(nx - s.x) > 0.1 ? s.walk + 1 : 0;
    s.x = nx;
  }
  function damage(d) {
    const s = state;
    if (s.safe) return;            // unos instantes de invulnerabilidad
    s.events.push('herido'); s.hp = Math.max(0, s.hp - d); s.safe = C.SAFE_TIME; s.calm = 0; s.shake = 6;
    if (!s.hp) { s.events.push('derrota'); s.dead = 1; s.attack = s.breath = 0; }
    else if (!s.attack && !s.breath) s.hurt = C.HURT_TIME;
  }
  function spawn() {
    const s = state; if (s.bossMode) return;
    const edge = () => Math.random() < .5 ? s.cam - 40 : s.cam + C.VIEW_W + 40;
    if (--s.tankWait <= 0) {
      if (s.tanks.length < (s.percent > 40 ? 2 : 1)) s.tanks.push({x:edge(), stop:rnd(60,120), wait:90, dir:1});
      s.tankWait = 240;
    }
    if (--s.heliWait <= 0) {
      if (s.helis.length < (s.percent > 60 ? 2 : 1)) s.helis.push({x:edge(), y:rnd(102,118), stop:rnd(65,125), wait:120, dir:1});
      s.heliWait = 360;
    }
  }
  // Los enemigos se acercan hasta su distancia de tiro y disparan
  function enemy(e, speed, heli) {
    const s = state, dx = s.x - e.x;
    e.dir = Math.sign(dx) || 1;
    e.moving = Math.abs(dx) > e.stop;
    if (e.moving) e.x += e.dir * speed;
    else if (--e.wait <= 0) {
      e.wait = heli ? 170 : 140;
      const x = e.x + e.dir*26, y = heli ? e.y + 6 : G - 22;
      const ty = heli ? G - 45 : y, d = Math.hypot(s.x - x, ty - y), v = heli ? 1.6 : 2.1;
      s.events.push('disparo'); s.shots.push({x, y, vx:(s.x - x)/d*v, vy:(ty - y)/d*v, missile:heli});
    }
  }
  function combat() {
    const s = state;
    spawn();
    s.tanks.forEach(t => enemy(t, .6, false));
    s.helis.forEach(h => enemy(h, .9, true));
    s.tanks = destroy(s.tanks, t => !s.jy && s.walk && Math.abs(t.x - s.x) < 22, 300); // aplastar
    s.shots = s.shots.filter(p => {
      if (p.delay > 0) { p.delay--; return true; }
      p.vy += p.g || 0; p.x += p.vx; p.y += p.vy;
      const feet = G - s.jy, top = feet - (s.crouch ? 58 : 90);
      if (Math.abs(p.x - s.x) < 22 && p.y > top && p.y < feet) {
        damage(p.dmg || (p.missile ? C.MISSILE_DMG : C.SHELL_DMG)); boom(p.x, p.y); return false;
      }
      if (p.g && p.y >= G) boom(p.x, G - 4);
      return p.y < G && p.x > s.cam - 80 && p.x < s.cam + 560;
    });
  }
  function strike() {
    const s = state, b = target(20, C.HIT_REACH);
    if (b) { boom(s.dir > 0 ? b.x : b.x + b.w, G - 50); crack(b, 1); }
    const hit = e => { const a = (e.x - s.x)*s.dir; return a > -20 && a < C.HIT_REACH + 15; };
    bossHit(C.HIT_REACH, 1);
    s.tanks = destroy(s.tanks, t => s.jy < 30 && hit(t), 300);
    s.helis = destroy(s.helis, h => hit(h) && Math.abs(h.y - (G - s.jy - 55)) < 40, 500);
  }
  // Boca según la inclinación de la cabeza
  function mouth(aim) {
    const d = C.POSES.map(p => Math.abs(p - aim)), [mx,my] = C.MOUTHS[d.indexOf(Math.min(...d))];
    return {x:state.x + state.dir*mx, y:G + my};
  }
  // El aliento empieza apuntando al suelo y va subiendo: solo destruye lo que toca
  function sweep() {
    const s = state;
    if (s.breath < C.BREATH_FIRE || s.breath > C.BREATH_STOP) return;
    s.aim = 48 - 80*(s.breath - C.BREATH_FIRE)/(C.BREATH_STOP - C.BREATH_FIRE); // grados, + es abajo
    const m = mouth(s.aim), r = s.aim*Math.PI/180, dx = Math.cos(r)*s.dir, dy = Math.sin(r);
    const len = dy > 0 ? Math.min(C.BEAM_LEN, (G - m.y)/dy) : C.BEAM_LEN;
    s.beam = {x:m.x, y:m.y, aim:s.aim, len};
    if (len < C.BEAM_LEN && s.breath % 4 === 0) boom(m.x + dx*len, G - 4);
    const pts = [];
    for (let q = 0; q <= len; q += 5) pts.push([m.x + dx*q, m.y + dy*q]);
    const touch = (x,y,hw,hh) => pts.some(([u,v]) => Math.abs(u - x) < hw && Math.abs(v - y) < hh);
    for (const b of s.buildings)
      if (b.hp > 0 && touch(b.x + b.w/2, G - b.h/2, b.w/2, b.h/2)) { boom(b.x + b.w/2, G - 60, true); crack(b, 3); }
    s.tanks = destroy(s.tanks, t => touch(t.x, G - 16, 32, 18), 300);
    s.helis = destroy(s.helis, h => touch(h.x, h.y, 38, 24), 500);
    s.shots = destroy(s.shots, p => !p.delay && touch(p.x, p.y, 10, 10), 0);
    if (!s.beamHit && s.boss && touch(s.boss.x, G - 52, 64, 52)) { s.beamHit = true; bossHit(1e9, 6); }
  }
  // Salto: dispara el aliento hacia abajo y sale impulsado
  function jump(keys) {
    const s = state;
    if (keys.up && !s.upPrev && !s.jy && !s.breath && !s.hurt && s.energy >= C.JUMP_COST) {
      s.vj = C.JUMP_SPEED; s.jy = .1; s.jet = 22; s.energy -= C.JUMP_COST; s.events.push('rayo');
      boom(s.x + s.dir*30, G - 4, true);
      s.tanks = destroy(s.tanks, t => Math.abs(t.x - s.x - s.dir*30) < 36, 300);
    }
    s.upPrev = keys.up;
    if (s.jet) s.jet--;
    if (s.jy) {
      s.jy += s.vj; s.vj -= C.GRAVITY;
      if (s.jy <= 0) { s.jy = s.vj = s.jet = 0; s.shake = 3; puff(s.x, G - 6, 9, 30); }
    }
  }
  // Cristales de energía: curan al pasar por encima
  function pickups() {
    const s = state;
    s.items = s.items.filter(it => {
      if (s.jy < 40 && Math.abs(it.x - s.x) < 24) {
        s.hp = Math.min(C.HP, s.hp + C.HEAL); points(50, it.x, G - 40); s.events.push('cura'); return false;
      }
      return --it.life > 0;
    });
    if (--s.itemWait > 0) return;
    s.itemWait = C.ITEM_EVERY;
    for (let k = 0; k < 12 && !s.items.length; k++) {
      const x = clamp(s.x + rnd(-200,200), 70, C.WORLD_W - 70);
      const blocked = s.buildings.some(b => b.hp > 0 && b.x < Math.max(x, s.x) && b.x + b.w > Math.min(x, s.x));
      if (!blocked && Math.abs(x - s.x) > 70) s.items.push({x, life:900});
    }
  }

  // ---- Jefe final ----
  const HALF = 66;
  function startBoss() {
    const s = state;
    s.bossMode = true; s.warn = 150; s.tanks = []; s.helis = []; s.bossScore = s.score;
    s.hp = Math.min(C.HP, s.hp + 50); s.events.push('alarma');
  }
  function bossHit(reach, n) {
    const s = state, b = s.boss;
    if (!b || b.hp <= 0) return;
    const a = (b.x - s.x)*s.dir;
    if (a <= 0 || a - HALF >= reach) return;
    b.hp -= n; b.flash = 12; s.shake = Math.max(s.shake, 4);
    boom(b.x - s.dir*50, G - 60, true); points(100*n, b.x, G - 110); s.events.push('golpe');
    if (b.hp <= 0) { b.dying = 0; s.shots = []; points(5000, b.x, G - 130); s.events.push('derrumbe'); }
  }
  function bossUpdate() {
    const s = state;
    if (s.warn > 0 && --s.warn === 0)
      s.boss = {x:Math.min(C.WORLD_W + 60, s.x + 380), hp:C.BOSS_HP, wait:90, n:0, dir:-1, flash:0, dying:0};
    const b = s.boss;
    if (!b) return;
    if (b.hp <= 0) {
      if (++b.dying % 8 === 0) { boom(b.x + rnd(-60,60), G - rnd(10,100), true); s.events.push('explosion'); s.shake = 6; }
      if (b.dying > 130) { s.mode = 'win'; s.wait = 0; s.bonus = Math.round(s.hp)*50; s.score += s.bonus; s.events.push('victoria'); }
      return;
    }
    if (b.flash) b.flash--;
    const dx = s.x - b.x; b.dir = dx < 0 ? -1 : 1;
    if (Math.abs(dx) > 160) b.x += b.dir*.7;
    if (b.x - s.cam > C.VIEW_W + 40 || --b.wait > 0) return;
    b.wait = b.hp < C.BOSS_HP/2 ? 90 : 130; // a media vida se enfada
    s.events.push('disparo');
    const high = ++b.n % 2; // alterna salvas altas (agáchate) y bajas (salta)
    for (let k = 0; k < 2; k++)
      s.shots.push({x:b.x + b.dir*70, y:G - (high ? 74 : 14), vx:b.dir*2.4, vy:0, delay:1 + k*(high ? 30 : 24), missile:true, dmg:8});
  }
  function retry() { // si caes contra el jefe, repites solo el combate
    const boss = state.bossMode, score = state.bossScore;
    reset(); state.mode = 'play';
    if (boss) {
      state.buildings.forEach(b => b.hp = 0);
      Object.assign(state, {x:1250, cam:1080, score});
      startBoss();
    }
  }

  function update(keys, tapped) {
    const s = state;
    const tap = tapped || (keys.hit && !s.prevHit);
    s.prevHit = keys.hit; s.frame++; s.wait++;
    if (s.mode === 'menu') { if (tap) { s.mode = 'story'; s.wait = 0; } return; }
    if (s.mode === 'story') { if (tap && s.wait > 20) { s.wait = 0; if (++s.page >= TEXTOS.historia.length) s.mode = 'play'; } return; }
    if (s.mode === 'win') { if (tap && s.wait > 90) reset(); return; }
    s.shake = s.shake < .3 ? 0 : s.shake * .82;
    s.fx = s.fx.filter(f => ++f.t < 24);
    effects();
    if (s.dead) { s.dead++; if (s.dead > 130 && tap) retry(); return; }
    if (s.safe > 0) s.safe--;
    if (s.hurt > 0) s.hurt--;
    if (s.attack && ++s.attack > C.HIT_TIME) s.attack = 0;
    if (s.breath && ++s.breath > C.BREATH_END) s.breath = 0;
    if (!s.breath) s.energy = Math.min(100, s.energy + C.RECHARGE); // el aliento se recarga
    jump(keys);
    s.crouch = keys.down && !s.jy && !s.attack && !s.breath;
    if (!s.attack && !s.breath && !s.hurt && !s.crouch) {
      if (keys.hit) { s.attack = 1; s.events.push('zarpazo'); }
      else if (keys.breath && !s.jy && s.energy >= 100) { s.breath = 1; s.energy = 0; s.beamHit = false; s.events.push('carga'); }
    }
    move(keys);
    if (s.attack === C.HIT_AT) strike();
    if (s.breath === C.BREATH_FIRE) s.events.push('rayo');
    sweep();
    pickups();
    combat();
    bossUpdate(); s.time++;
    if (!s.bossMode && s.buildings.every(b => !b.hp)) startBoss();
    // sin recibir golpes durante un rato, se regenera
    s.healing = ++s.calm > C.REGEN_AFTER && s.hp < C.HP && !s.dead;
    if (s.healing) s.hp = Math.min(C.HP, s.hp + C.REGEN_RATE);
    const lost = s.buildings.reduce((n,b) => n + 3 - Math.max(0,b.hp), 0);
    s.percent = Math.round(lost * 100 / (s.buildings.length * 3));
    const camTarget = s.x - (s.dir > 0 ? 170 : 310);
    s.cam = clamp(s.cam + (camTarget - s.cam) * 0.08, 0, C.WORLD_W - C.VIEW_W);
  }
  reset();
  return {state, update, reset};
})();
