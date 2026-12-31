// Sonidos sintetizados con Web Audio: sin archivos ni dependencias
const Sound = (() => {
  let ac, noise;
  // Safari solo deja sonar después de que toques la pantalla o una tecla
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ac) {
      ac = new AC(); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      noise.getChannelData(0).forEach((_, i, d) => d[i] = Math.random()*2 - 1);
    }
    if (ac.state !== 'running') ac.resume();
  }
  ['touchend','pointerup','keydown'].forEach(e => addEventListener(e, unlock));
  function env(vol, dur) {
    const g = ac.createGain(), t = ac.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    g.connect(ac.destination); return g;
  }
  function slide(param, from, to, dur) {
    param.setValueAtTime(from, ac.currentTime); param.exponentialRampToValueAtTime(to, ac.currentTime + dur);
  }
  function hiss(vol, dur, from, to) { // ruido filtrado: golpes, derrumbes
    const s = ac.createBufferSource(), f = ac.createBiquadFilter();
    s.buffer = noise; s.loop = true; f.type = 'lowpass'; slide(f.frequency, from, to, dur);
    s.connect(f); f.connect(env(vol, dur)); s.start(); s.stop(ac.currentTime + dur);
  }
  function tone(type, vol, dur, from, to) {
    const o = ac.createOscillator();
    o.type = type; slide(o.frequency, from, to, dur);
    o.connect(env(vol, dur)); o.start(); o.stop(ac.currentTime + dur);
  }
  const FX = {
    zarpazo:   () => hiss(.15, .18, 2500, 300),
    golpe:     () => { hiss(.5, .2, 900, 100); tone('square', .15, .15, 140, 50); },
    derrumbe:  () => { hiss(.6, 1.1, 1200, 60); tone('sine', .5, .8, 90, 30); },
    explosion: () => { hiss(.45, .5, 3000, 80); tone('triangle', .3, .35, 200, 40); },
    carga:     () => tone('sine', .2, .4, 200, 900),
    rayo:      () => { tone('sawtooth', .15, .75, 700, 180); hiss(.25, .75, 6000, 800); },
    disparo:   () => tone('square', .07, .12, 500, 120),
    herido:    () => tone('sawtooth', .25, .25, 220, 60),
    alarma:    () => [0, 300, 600].forEach(ms => setTimeout(() => tone('square', .1, .22, 520, 380), ms)),
    victoria:  () => [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone('square', .1, .3, f, f), i*170)),
    cura:      () => { tone('sine', .25, .2, 500, 900); tone('sine', .2, .35, 750, 1500); },
    derrota:   () => tone('triangle', .4, 1.4, 300, 40)
  };
  return { play(name) { if (ac && ac.state === 'running') FX[name]?.(); } };
})();
