# v0.6.1
Teclado: ↑ salto, ↓ agacharse. `img/cabeza_tira.png` (5 inclinaciones) y `img/agachado.png`.
Textos, historia y dedicatoria en `js/textos.js`. Jefe: `img/jefe.png`.
Sonido en `js/sound.js` (se activa al primer toque). Destruir varias cosas seguidas multiplica los puntos.
Tanques: golpéalos o aplástalos. Helicópteros: golpe o aliento atómico. El rayo atraviesa todo lo que alcanza. Dificultad en `js/config.js`.
Para cambiar una animación, sustituye su PNG en `img/` (mismo nombre, fotogramas de 176 px de ancho, pies abajo).
`andar_tira` y `pegar_tira` son las tuyas. `aliento_tira` tiene 4: carga, boca encendida, disparo y humo. `rayo.png` va aparte.

Probar en el iPad (misma Wi-Fi que el Mac):
1. En el Mac, dentro de esta carpeta: `python3 -m http.server 8000`
2. Mira la IP del Mac en Ajustes del Sistema > Wi-Fi > Detalles.
3. En Safari del iPad: `http://IP-DEL-MAC:8000`

Guardar la versión con Git:
`git init && git add . && git commit -m "v0.3.5 sprites"`

Escenario en `img/`, a píxel real (se amplía x3): `cielo`, `lejos`, `medio`, `suelo`, `arbol`, `farola`, `maquina` y `edificio_1` a `6` (cuatro estados).
