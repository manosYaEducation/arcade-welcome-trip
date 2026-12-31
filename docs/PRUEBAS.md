# Pruebas y criterios de aceptación

## Ensayo local reproducible

Desde la raíz del repositorio con Node 24, pnpm 11 y Chrome o Chromium disponible, ejecuta `pnpm install --frozen-lockfile --ignore-scripts` y luego `pnpm qa`. Si falta el navegador para Playwright, usa `pnpm exec playwright install chromium`. Los pasos pesados corren en serie para limitar el consumo de memoria. El programa se detiene si falla cualquiera. Las salidas temporales quedan en `artifacts` y las pruebas seleccionadas para revisión se guardan en [evidence](../evidence).

| Prueba | Qué se verifica |
| --- | --- |
| `pnpm test` | Física, metas, lectura de manos, pases, datos recibidos, desconexión y cinco retardos artificiales, desde 0 hasta 480 ms por envío. |
| `node tests/stress.mjs` | 4.096 rondas de dupla, 2.048 de vuelo, 2.048 secuencias sintéticas de manos y 4.096 estados de pase. Semilla fija. |
| `node tests/qa-editor.cjs` | 18.750 configuraciones en DOM y Canvas, con seis cuerpos y cinco categorías de cinco opciones. Se revisan estado, contorno, pin y diferencias de dibujo. |
| `node tests/qa-mural.cjs` | 11.400 evaluaciones locales de reglas de identidad, privacidad, consentimiento, moderación y retiro. No ejecuta el servicio real. |
| `node tests/qa-evm.cjs` | Contrato real en memoria con 128 escenarios, 1.539 llamadas y 256 intentos descartados antes de llamar. Las 641 reversiones esperadas son controles de política. |
| `node tests/simulator.cjs` | Arranque del trabajador con las cabeceras de despliegue, saldo inicial, canje, duplicado y control negativo del otro pase. |
| `node tests/camera.cjs` | Permiso rechazado, respuesta tardía, manos sintéticas, pausa al perder señal, apagado y cambio a botones. Carga del detector real con video sintético en HTTP local y en HTML portátil. |
| `node tests/web.cjs` | Tres juegos en navegador con reloj acelerado, doble clic, pase distinto, cierre simulado, recarga, práctica, reinicio, inactividad y anchos de 320 a 1.440 píxeles. |
| `node tests/prueba-proyector.cjs` | Plaza, 500 pases simulados, cola, panel, aprobación y retiro, filtro, pantalla del operador y juego en la ventana de público. |

## Red y permisos

Estas pruebas se ejecutan por separado. Usan conexiones reales con el Firebase de ensayo. Los navegadores se abren en perfiles aislados. No se necesitan credenciales administrativas.

```powershell
$env:WT_FIREBASE_TEST = 'arcade-welcome-trip-v2'
node tests/firebase.mjs
node tests/online.cjs
$env:WT_EXIT = '1'
node tests/online.cjs
Remove-Item Env:WT_EXIT
```

El primer comando de prueba crea una sala aleatoria y tres identidades anónimas y luego las elimina. Verifica 26 casos, incluidos cupos, acceso a los controles propios y ajenos, campos inválidos y eliminación de la sala. El segundo simula una persona con teclado y otra con pantalla táctil. Comprueba que una tercera no pueda entrar, compara los puntajes finales y prueba el canje por separado. La variante `WT_EXIT` retira a J2 y comprueba que J1 siga en práctica.

Para repetir en una Preview autorizada del laboratorio, define `WT_DEMO_URL` con el origen HTTPS, sin ruta. Ejecuta `node tests/simulator.cjs`, `node tests/web.cjs`, `node tests/online.cjs` y `node tests/qr.cjs`. La prueba QR usa una sala de ensayo, lee la URL del enlace que alimenta el QR y confirma el regreso del mismo pase. El puntaje de Cazaluces en esa prueba es sintético.

## Cómo interpretar los resultados

- Los escenarios de lógica, combinaciones de diseño, llamadas al contrato y pruebas de acceso son unidades distintas. No se deben sumar para declarar personas, tracción o concurrencia.
- La prueba de red usa dos contextos de navegador separados en un mismo equipo. No comprueba dos operadores móviles, calidad de una cámara física, diversidad de iluminación ni asistencia a una feria.
- La demora aplicada en las pruebas de sincronización es artificial. No representa una medición de la red del recinto.
- El reporte de bytes observados incluye solo los mensajes identificados por la prueba. Excluye el protocolo de transporte y los recursos de la web. No sirve para facturar.
- El puntaje, la cantidad de pases y las ráfagas del ensayo dependen de la velocidad de cada navegador. La igualdad del resultado entre J1 y J2 es el criterio.
- Queda pendiente el ensayo de terreno con dos personas, luz frontal, un teléfono con datos móviles, un segundo proveedor, un gesto que cruza el centro y una salida inesperada. Repetir con y sin cámara. Medir cuánto demora entrar y cuántas parejas terminan sin ayuda.
