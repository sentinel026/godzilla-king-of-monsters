// Todo el dibujo. El monstruo sale de las tiras PNG de img/
const Render = (() => {
  const ctx = document.getElementById('game').getContext('2d');
  const score = document.getElementById('score');
  const load = n => Object.assign(new Image(), {src:`img/${n}.png`});
  const IMG = {walk:load('andar_tira'), hit:load('pegar_tira'), breath:load('aliento_tira'), beam:load('rayo')};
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
    for (const x of [8, 96, 250, 345]) art(ART.arbol, x - c, G);
    for (const x of [62, 180, 290, 400]) art(ART.farola, x - c, G + 1);
    for (const x of [116, 414]) art(ART.maquina, x - c, G);
    s.buildings.forEach((b,i) => art(EDIFICIOS[i], b.x/2 - c, G, 3 - Math.max(0, b.hp), 4));
  }
  // Cada animación es una tira PNG: fotogramas de CELL_W de ancho con los pies abajo
  function frameFor(s) {
    if (s.breath) return [IMG.breath, s.breath < 13 ? 0 : s.breath < CONFIG.BREATH_FIRE ? 1 : s.breath <= CONFIG.BREATH_STOP ? 2 : 3];
    if (s.attack) return [IMG.hit, Math.min(6, Math.floor((s.attack-1)/5))];
    const n = Math.max(1, IMG.walk.width / CONFIG.CELL_W);
    return [IMG.walk, Math.floor(s.walk/6) % n];
  }
  function drawKaiju(s, cam) {
    ctx.save();
    ctx.translate((Math.round(s.x/2) - Math.round(cam/2))*2, CONFIG.GROUND_Y);
    ctx.scale(s.dir/K, 1/K); // 1 píxel del sprite = 1 píxel del lienzo
    const [img, i] = frameFor(s), w = CONFIG.CELL_W, h = img.height;
    if (h) ctx.drawImage(img, i*w,0,w,h, -CONFIG.CELL_AX,-h,w,h);
    if (s.breath >= CONFIG.BREATH_FIRE && s.breath <= CONFIG.BREATH_STOP) {
      const bw = IMG.beam.width, bh = IMG.beam.height, mx = CONFIG.BEAM_X, my = CONFIG.BEAM_Y;
      const len = Math.round(s.beamLen*K/3)*3, tip = Math.min(45, len);
      ctx.drawImage(IMG.beam, 0,0,bw-45,bh, mx,my,len-tip,bh);           // cuerpo estirable
      ctx.drawImage(IMG.beam, bw-tip,0,tip,bh, mx+len-tip,my,tip,bh);    // punta
    }
    ctx.restore();
  }
  function draw(s) {
    const cam = Math.round(s.cam);
    ctx.save();
    const tiembla = () => Math.round((Math.random()-.5)*s.shake/2)*2;
    if(s.shake) ctx.translate(tiembla(), tiembla());
    drawCity(s, cam);
    drawKaiju(s, cam);
    ctx.restore();
    rect(8,8,122,24,'#0a1020'); text('TOKYO · SECTOR 01',14,19,8); text('MONSTER ALERT',14,28,7,'#ffb76b');
    score.textContent = 'DAÑO: ' + s.percent + '%';
  }
  return {draw};
})();
