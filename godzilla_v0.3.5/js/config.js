// Todos los números ajustables del juego (los tiempos van en pasos: 60 = 1 segundo)
const CONFIG = {
  VIEW_W: 480, VIEW_H: 270, SCALE: 1.5,  // lienzo real: 720x405
  WORLD_W: 960, GROUND_Y: 188,
  SPEED: 1.6, ACCEL: 0.16,
  HIT_TIME: 35, HIT_AT: 16, HIT_REACH: 75,
  BREATH_FIRE: 25, BREATH_STOP: 69, BREATH_END: 85, BREATH_COOLDOWN: 100,
  BEAM_START: 37, BEAM_LEN: 125,
  CELL_W: 176, CELL_AX: 83,             // ancho de fotograma y posición del cuerpo en él
  BEAM_X: 55, BEAM_Y: -141,               // boca, en píxeles del sprite
  FRONT: 41                              // distancia del centro al morro
};
