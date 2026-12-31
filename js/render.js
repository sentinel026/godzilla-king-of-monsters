// Todo el dibujo. El monstruo sale de las tiras PNG de img/
const Render = (() => {
  const ctx = document.getElementById('game').getContext('2d');
  const score = document.getElementById('score');
  const load = n => Object.assign(new Image(), {src:`img/${n}.png`});
  const IMG = {walk:load('andar_tira'), hit:load('pegar_tira'), breath:load('aliento_tira'), beam:load('rayo'),
    hurt:load('dano_tira'), regen:load('regen_tira'), die:load('morir_tira'), boss:load('jefe'), tank:load('tanque'), head:load('cabeza_tira'), crouch:load('agachado'), heli:load('helicoptero')};
  const K = CONFIG.SCALE, snap = v => Math.round(v*K)/K; // ajusta al píxel real
  ctx.setTransform(K,0,0,K,0,0); ctx.imageSmoothingEnabled = false;
  function rect(x,y,w,h,col){ctx.fillStyle=col;const X=snap(x),Y=snap(y);ctx.fillRect(X,Y,snap(x+w)-X,snap(y+h)-Y)}
  function text(t,x,y,size,col='#f4f1d0'){ctx.fillStyle=col;ctx.font=`bold ${size}px monospace`;ctx.fillText(t,x,y)}

  const ART = {};
  for (const n of ['cielo','lejos','medio','suelo','farola','maquina','arbol']) ART[n] = load(n);
  const EDIFICIOS = [1,2,3,4,5,6].map(n => load('edificio_' + n));
  const P = 3 / K; // 1 píxel de arte = 3 del lienzo, como el monstruo
  // x, y en píxeles de arte (y = base). i de n = fotograma dentro de una tira
  function art(img, x, y, i = 0, n = 1) {
    const w = img.width / n, h = img.height;
    if (h) ctx.drawImage(img, i*w,0,w,h, Math.round(x)*P, (y - h)*P, w*P, h*P);
  }
  function drawCity(s, cam) {
    const c = Math.round(cam / 2), G = CONFIG.GROUND_Y / 2;
    rect(-8,-8,496,200,'#0a0c22'); rect(-8,188,496,90,'#22223c');
    art(ART.cielo, 0, G);
    for (const [img, speed] of [[ART.lejos, .2], [ART.medio, .45]]) {
      const x = -(Math.round(c * speed) % 240);
      art(img, x, G); art(img, x + 240, G);
    }
    for (let k = -1; k < 3; k++) art(ART.suelo, k*240 - c % 240, G + 41);
    for (const x of [8, 96, 250, 345, 470, 560, 690, 770]) art(ART.arbol, x - c, G);
    for (const x of [62, 180, 290, 400, 520, 640, 730]) art(ART.farola, x - c, G + 1);
    for (const x of [116, 414]) art(ART.maquina, x - c, G);
    s.buildings.forEach((b,i) => {
      const x = b.x/2 - c, img = EDIFICIOS[i % 6];
      if (!b.fall) return art(img, x, G, 3 - b.hp, 4);
      art(img, x, G, 3, 4); // derrumbe: los escombros debajo y el edificio hundiéndose
      const w = img.width/4, t = b.fall / CONFIG.FALL_TIME, h = Math.round(img.height * (1 - t*t));
      if (h) ctx.drawImage(img, 2*w,0,w,h, Math.round(x + (b.fall % 4 < 2 ? -1 : 1))*P, (G - h)*P, w*P, h*P);
    });
  }
  // Cada animación es una tira PNG: fotogramas de CELL_W de ancho con los pies abajo
  function frameFor(s) {
    if (s.dead) return [IMG.die, Math.min(4, Math.floor(s.dead/16)), 5];
    if (s.breath >= CONFIG.BREATH_FIRE && s.breath <= CONFIG.BREATH_STOP) {
      const d = CONFIG.POSES.map(p => Math.abs(p - s.aim)); return [IMG.head, d.indexOf(Math.min(...d))];
    }
    if (s.jet) return [IMG.head, 0];
    if (s.crouch) return [IMG.crouch, 0];
    if (s.breath) return [IMG.breath, s.breath < 13 ? 0 : s.breath < CONFIG.BREATH_FIRE ? 1 : s.breath <= CONFIG.BREATH_STOP ? 2 : 3];
    if (s.attack) return [IMG.hit, Math.min(6, Math.floor((s.attack-1)/5))];
    if (s.hurt) return [IMG.hurt, Math.min(3, Math.floor((CONFIG.HURT_TIME - s.hurt)/6))];
    if (s.healing && !s.walk) return [IMG.regen, Math.floor(s.frame/12) % 3];
    const n = Math.max(1, IMG.walk.width / CONFIG.CELL_W);
    return [IMG.walk, Math.floor(s.walk/6) % n];
  }
  function drawKaiju(s, cam) {
    ctx.save();
    ctx.translate((Math.round(s.x/2) - Math.round(cam/2))*2, CONFIG.GROUND_Y - Math.round(s.jy/2)*2);
    ctx.scale(s.dir/K, 1/K); // 1 píxel del sprite = 1 píxel del lienzo
    const [img, i, n] = frameFor(s), w = n ? img.width/n : CONFIG.CELL_W, h = img.height;
    ctx.globalAlpha = !s.dead && (s.safe >> 2) & 1 ? .55 : 1; // parpadea al recibir daño
    if (h) ctx.drawImage(img, i*w,0,w,h, n ? -w/2 : -CONFIG.CELL_AX,-h,w,h);
    ctx.restore();
  }
  function drawCombat(s, cam) {
    const c = Math.round(cam/2), px = x => (Math.round(x/2) - c)*2; // al píxel de arte
    function unit(img, x, y, i, flip) { // tira de 2 fotogramas, apoyada en y
      const w = img.width/2, h = img.height;
      if (!h) return;
      ctx.save(); ctx.translate(px(x), Math.round(y/2)*2); ctx.scale(flip ? -2 : 2, 2);
      ctx.drawImage(img, i*w,0,w,h, -w/2,-h,w,h); ctx.restore();
    }
    for (const t of s.tanks) unit(IMG.tank, t.x, CONFIG.GROUND_Y + 8, t.moving ? (s.frame >> 3) % 2 : 0, t.dir > 0);
    for (const h of s.helis) unit(IMG.heli, h.x, h.y + 18, (s.frame >> 2) % 2, h.dir > 0);
    for (const it of s.items) { // cristal de energía
      if (it.life < 180 && (s.frame >> 3) % 2) continue;
      const x = px(it.x), y = CONFIG.GROUND_Y - 26 - ((s.frame >> 4) % 2)*2;
      [8,16,20,16,8].forEach((w,k) => rect(x - w/2 - 2, y + k*4, w + 4, 4, '#0e2a26'));
      [4,12,16,12,4].forEach((w,k) => rect(x - w/2, y + k*4, w, 4, k < 2 ? '#8dffc0' : '#2fc978'));
      rect(x-4,y+4,2,8,'#ffffff'); rect(x-2,y-10,4,8,'#8dffc0'); rect(x-4,y-8,8,4,'#8dffc0');
    }
    const b = s.boss;
    if (b && b.dying < 110) {
      ctx.globalAlpha = (b.flash >> 1) & 1 ? .5 : 1;
      unit(IMG.boss, b.x + (b.hp <= 0 ? (s.frame % 4 < 2 ? -3 : 3) : 0), CONFIG.GROUND_Y + 8, (s.frame >> 3) % 2, b.dir > 0);
      ctx.globalAlpha = 1;
    }
    for (const p of s.shots) {
      const x = px(p.x), y = Math.round(p.y/2)*2, back = p.vx > 0 ? -1 : 1;
      rect(x-4,y-2,8,4, p.missile ? '#e8ecff' : '#ffd27a');
      rect(x+back*8-2,y-2,4,4,'#ff8028'); rect(x+back*14-1,y-1,2,2,'#8a80a8');
    }
    for (const f of s.fx) { // explosiones de píxeles
      const col = f.t < 6 ? '#fff6d0' : f.t < 12 ? '#ffb03a' : f.t < 17 ? '#e0502c' : '#4a4466';
      const size = Math.max(2, (f.big ? 10 : 6) - (f.t >> 2) & ~1);
      for (let i = 0; i < (f.big ? 16 : 9); i++) {
        const r = f.t * (f.big ? 1.3 : .8) * (i%3 ? 1 : .5), a = i*2.4;
        rect(px(f.x + Math.cos(a)*r), Math.round((f.y + Math.sin(a)*r)/2)*2, size, size, col);
      }
    }
    for (const p of s.puffs) { // polvo y humo
      const r = Math.round(p.r/2)*2, x = px(p.x), y = Math.round(p.y/2)*2;
      ctx.globalAlpha = .65 * (1 - p.t/p.max);
      rect(x-r, y-r+2, r*2, r*2-4, '#8a80a8'); rect(x-r+2, y-r, r*2-4, r*2, '#8a80a8');
    }
    ctx.globalAlpha = 1;
    for (const p of s.bits) { // escombros
      const n = p.big ? 8 : 4, x = px(p.x), y = Math.round(p.y/2)*2 - n;
      rect(x, y, n, n, '#14101e'); rect(x, y, n-2, n-2, p.color);
    }
    for (const p of s.pops) text('+' + p.v, px(p.x) - 14, p.y - p.t*.6, p.combo > 1 ? 12 : 9, p.combo > 1 ? '#ffd47a' : '#ffffff');
  }
  function drawHud(s) {
    rect(8,54,122,14,'#0a1020'); text('RAYO',14,64,8); rect(38,58,86,5,'#3a2a44');
    rect(38,58,86*s.energy/100,5, s.energy < 100 ? '#2a6a9a' : (s.frame >> 3) % 2 ? '#d8ffff' : '#4fc8ff');
    if (s.boss && s.boss.hp > 0 && s.boss.wait < 55) mid(s.boss.n % 2 ? '▲ ¡SALTA!' : '▼ ¡AGÁCHATE!', 60, 14, '#ffd47a');
    if (s.warn > 0 && (s.warn >> 4) % 2) mid('¡ALERTA! SE ACERCA FORTÍN', 80, 18, '#ff7a5a');
    const b = s.boss;
    if (b && b.hp > 0) { rect(150,8,180,18,'#0a1020'); mid('FORTÍN', 16, 8, '#ff9a7a'); rect(154,19,172,4,'#3a2a44'); rect(154,19,172*b.hp/CONFIG.BOSS_HP,4,'#e0502c'); }
    if (s.combo > 1 && s.comboTime > 0) text('COMBO x' + s.combo, 400, 20, 12, '#ffd47a');
    rect(8,36,122,16,'#0a1020'); text('VIDA',14,47,8);
    rect(38,41,86,6,'#3a2a44'); rect(38,41,86*s.hp/CONFIG.HP,6, s.hp > 35 ? '#5ad67a' : '#e0502c');
    if (s.dead > 90) {
      rect(0,96,480,58,'#0a0c1e'); text('HAS CAÍDO',198,120,18,'#ff7a5a'); text('PUNTOS: ' + s.score, 204, 108, 9);
      if (s.dead > 130) text('Pulsa GOLPE para volver a intentarlo',138,142,9);
    }
  }
  function mid(t, y, size, col) { ctx.textAlign = 'center'; text(t, 240, y, size, col); ctx.textAlign = 'left'; }
  function drawScreen(s) { // menú, historia y victoria
    score.textContent = '';
    const blink = (s.frame >> 5) % 2;
    if (s.mode === 'menu') {
      rect(0,0,480,86,'#0a0c1ed0');
      mid(TEXTOS.titulo[0], 34, 30, '#7fe0f0'); mid(TEXTOS.titulo[1], 54, 16, '#ffd47a'); mid(TEXTOS.dedicatoria, 74, 9);
      if (blink) mid('TOCA LA PANTALLA PARA EMPEZAR', 232, 12);
    } else if (s.mode === 'story') {
      rect(30,50,420,150,'#0a0c1eee');
      TEXTOS.historia[s.page].forEach((l,i) => mid(l, 105 + i*24, 12));
      if (blink) mid('Toca para continuar', 182, 9, '#ffd47a');
    } else {
      rect(30,20,420,190,'#0a0c1eee');
      mid('VICTORIA', 58, 28, '#ffd47a');
      mid(TEXTOS.victoria[0], 86, 11); mid(TEXTOS.victoria[1], 104, 11, '#7fe0f0');
      const t = Math.round(s.time/60);
      mid('Bonus de vida: ' + s.bonus, 134, 10); mid('PUNTOS: ' + s.score, 154, 16);
      mid('Tiempo: ' + Math.floor(t/60) + ':' + String(t%60).padStart(2,'0'), 172, 10);
      if (s.wait > 90 && blink) mid('Toca para volver al menú', 198, 9, '#ffd47a');
    }
  }
  // El rayo sale de la boca con el ángulo que marca la lógica
  function beam(cam, x, y, deg, len, dir) {
    const h = IMG.beam.height;
    if (!h) return;
    ctx.save(); ctx.translate((Math.round(x/2) - Math.round(cam/2))*2, y); ctx.scale(dir, 1); ctx.rotate(deg*Math.PI/180);
    ctx.drawImage(IMG.beam, 0,0,IMG.beam.width,h, 0, -h/K/2, len, h/K);
    ctx.restore();
  }
  function draw(s) {
    const cam = Math.round(s.cam);
    ctx.save();
    const tiembla = () => Math.round((Math.random()-.5)*s.shake/2)*2;
    if(s.shake) ctx.translate(tiembla(), tiembla());
    drawCity(s, cam);
    drawKaiju(s, cam);
    if (s.breath >= CONFIG.BREATH_FIRE && s.breath <= CONFIG.BREATH_STOP && s.beam) beam(cam, s.beam.x, s.beam.y, s.beam.aim, s.beam.len, s.dir);
    const [mx,my] = CONFIG.MOUTHS[0];
    if (s.jet) beam(cam, s.x + s.dir*mx, CONFIG.GROUND_Y - s.jy + my, 86, s.jy - my, s.dir);
    drawCombat(s, cam);
    ctx.restore();
    if (s.mode !== 'play') return drawScreen(s);
    rect(8,8,122,24,'#0a1020'); text('TOKYO · SECTOR 01',14,19,8); text('MONSTER ALERT',14,28,7,'#ffb76b');
    drawHud(s);
    score.textContent = 'PUNTOS ' + s.score + ' · DESTRUCCIÓN ' + s.percent + '%';
  }
  return {draw};
})();
