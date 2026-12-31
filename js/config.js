// Todos los números ajustables del juego (los tiempos van en pasos: 60 = 1 segundo)
const CONFIG = {
  VIEW_W: 480, VIEW_H: 270, SCALE: 1.5,  // lienzo real: 720x405
  WORLD_W: 1600, GROUND_Y: 188,
  SPEED: 1.6, ACCEL: 0.16,
  HIT_TIME: 35, HIT_AT: 16, HIT_REACH: 75,
  BREATH_FIRE: 25, BREATH_STOP: 84, BREATH_END: 100, BREATH_COOLDOWN: 100,
  BEAM_START: 37, BEAM_LEN: 125,
  CELL_W: 176, CELL_AX: 83,             // ancho de fotograma y posición del cuerpo en él
  BEAM_X: 55, BEAM_Y: -141,               // boca, en píxeles del sprite
  HP: 100, SHELL_DMG: 5, MISSILE_DMG: 7, // vida y daño (súbelos para más dificultad)
  SAFE_TIME: 45, HURT_TIME: 24, REGEN_AFTER: 300, REGEN_RATE: .12,
  FALL_TIME: 45,                          // duración del derrumbe
  BOSS_HP: 60,                            // golpe quita 1, aliento 6
  RECHARGE: .34,                          // recarga del rayo (100 = lleno, unos 5 s)
  JUMP_COST: 25, JUMP_SPEED: 5.2, GRAVITY: .17,
  HEAL: 30, ITEM_EVERY: 600,              // cristales de vida
  POSES: [36, 18, 0, -16, -32], MOUTHS: [[35, -60], [34, -67], [31, -74], [26, -79], [20, -82]],
  FRONT: 41                              // distancia del centro al morro
};
