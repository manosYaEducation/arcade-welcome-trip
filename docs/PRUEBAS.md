# Pruebas y criterios de aceptación

## Corte de la versión 1.5

A partir de una copia de esta rama, `node scripts/verify-evidence.mjs` vuelve a compilar el contrato y recalcula la ronda sin conectarse a una red. Requiere instalar antes las dependencias. También revisa que los datos de prueba estén separados de las métricas de público.

El [informe técnico](REVIEW-1.5.md) documenta las condiciones de reproducción. La [evidencia de la rama](../evidence/1.5/) separa datos sintéticos, resultados de la Preview y lecturas reales de Fuji. Las pruebas usan sesiones de navegador aisladas. Los ensayos de red quedan fuera de la batería local.

| Cómo repetirlo | Qué debe ocurrir |
| --- | --- |
| `pnpm qa` | Compila, genera el modo local y ejecuta 23 bloques en serie. Las 63 pruebas unitarias forman uno de esos bloques. Incluye caída simulada de Privy, juego de cámara, proyector y un regreso con credenciales ficticias. |
| `pnpm test:review` | Verifica el idioma, cinco anchos de ventana y el rechazo de una respuesta con puntaje distinto. Usa solo botones sintéticos y el servicio de repetición. |
| `pnpm test:beacons` | Ejecuta 5.000 secuencias con tres vuelos cada una. Comprueba que Rotor y Brisa puntúan igual con controles idénticos. No representa comportamiento humano. |
| `pnpm test:study` | Revisa cierre de ensayo y de feria sintético, datos omitidos, encuestas independientes, duplicados, exclusiones y exportación sin identificadores. |
| `pnpm check:pilot` | Consulta la red pública en modo de lectura. Requiere acceso a internet. No requiere cuenta de juego. El número de bloque cambia en cada ejecución. |
| `pnpm test:fuji` | Usa datos sintéticos por defecto. Con `WT_LIVE_FUJI=1` consulta el nodo público. Comprueba un vuelo de referencia de tres faros con secuencia y reloj del juego controlados. |
| `pnpm test:preview` | Con `WT_DEMO_URL` apuntando al laboratorio, compara 33 recursos y reconoce exclusivamente el añadido de comentarios de Vercel previsto para esta prueba. |
| `pnpm test:pair` | Solo en Firebase de ensayo con `WT_FIREBASE_TEST=arcade-welcome-trip-v2`, `WT_BRISA_E2E=fixture` y una Preview propia. Crea datos de prueba temporales, comprueba el cierre y elimina las cuentas. La identidad y la cadena del canje son simuladas. |

Ante una caída de Privy, `tests/privy-outage.cjs` impide llamadas externas, comprueba que no se envía ningún código y que el vuelo con Rotor sigue funcionando. El fallo de creación de cuenta del desarrollador en el panel de Privy es un problema separado que no se puede reproducir con este ensayo.

La validación manual que falta es una edición de testnet publicada por el administrador, una cuenta real de Privy recuperada tras el cierre, la comparación con una cuenta que nunca obtuvo a Brisa y una prueba con duplas reales según la [pauta de terreno](PILOTO-1.5.md).

## Corte de la versión 1.4

Consulta [la matriz de resultados y límites](VERSION-1.4.md) y [el protocolo de recuperación](RECUPERACION.md). La prueba en dos celulares valida la estación y la base de datos de laboratorio. Las credenciales firmadas de ensayo y la máquina virtual no prueban que Privy envíe correos o que la red pública haya registrado una entrega. Para aceptar el piloto se requiere comprobar ambas cosas por separado y completar el regreso con otro dispositivo.

## Corte de la versión 1.3

El [informe de la versión](VERSION-1.3.md) separa el recálculo local, la ejecución contra el servidor, los ensayos con permisos y las lecturas del nodo público. Las pruebas con red se ejecutan aparte de los 16 pasos locales. La evidencia de la 1.2 sigue en su ubicación histórica.

| Comando | Alcance |
| --- | --- |
| `node tests/replay-stress.mjs` | 2.048 rondas de botones a ocho frecuencias nominales entre 15 y 165 FPS. El lector compara los resultados y prueba una discrepancia de un punto por ronda. |
| `node tests/load-station.cjs` | 500 pases simulados, con SDK ficticio. Comprueba la recuperación por lote, el regreso de un pase y el bloqueo del cierre durante el guardado. |
| `node tests/lazy.cjs` | La EVM se carga al consultar el saldo de un pase vacío. Abrir el pasaporte o volar con Rotor no la descarga. |
| `node tests/fuji.cjs` | Respuestas RPC sintéticas, red equivocada, archivo inválido y reintento. Con `WT_LIVE_FUJI=1` realiza la consulta pública real desde el navegador. |
| `node scripts/fuji.mjs` | Compila en memoria, consulta Fuji y escribe el JSON con la huella del binario de ensayo. Nunca envía transacciones. |
| `node tests/duo-station.cjs` | Requiere `WT_FIREBASE_TEST=arcade-welcome-trip-v2`. Usa tres contextos, una ronda de 45 s con teclado automatizado, canje local y carga de historial tras la recarga y el cierre. |
| `node tests/scan-qr.cjs` | Decodifica los píxeles de cinco QR con jsQR y abre el destino leído desde una captura. Requiere el proyecto de prueba y la URL de Preview. |
| `node tests/preview.mjs` | Usa `WT_DEMO_URL` con el origen de la Preview, sin barra final. Compara 18 recursos y separa HTML con la barra de Vercel y saltos de línea normalizados por Git. Para estos últimos exige la huella de la publicación original. |
| `node scripts/capacity.mjs` | Calcula el tamaño de una sala ficticia y picos teóricos de conexiones para seis ventanas de llegada. No usa la red. |

## Corte de la versión 1.2

- El [ensayo local](../evidence/qa-local.json) completó 12 de 12 etapas, incluidas 36 pruebas de Node, 12.288 escenarios deterministas, 18.750 configuraciones del editor, 11.400 comprobaciones locales del mural y 1.539 llamadas a la máquina virtual. Las 641 reversiones esperadas forman parte de esas llamadas.
- En la [Preview](../evidence/online-preview.json) dos contextos terminaron con 630 puntos y ocho encendidos. Al [retirarse la segunda persona](../evidence/online-preview-salida.json), la primera continuó en práctica. Se bloqueó el ingreso de una tercera persona. Los [tres contextos de préstamo](../evidence/handoff.json) verificaron una ronda y saldos finales de uno para el origen y cero para el invitado.
- En el laboratorio se verificaron [54 decisiones de acceso](../evidence/firebase.json) con tres sesiones anónimas. En una prueba separada se rechazó un nuevo ingreso tras [121 segundos](../evidence/expiry.json) con HTTP 401 y se eliminaron las dos cuentas de prueba. Este último ensayo demora poco más de dos minutos.
- El ensayo de QR recuperó el pase de Rayito, probó repetir un puesto y luego validar uno distinto, moderó un saludo con perfil optativo y comprobó el canje con 12 puntos sintéticos. Al eliminar la sala, los observadores que seguían abiertos podían registrar un aviso de permisos denegados. Las comprobaciones del recorrido terminaron correctamente. En terreno hay que comprobar la salida de los teléfonos al cerrar la estación.
- Los archivos `online-local*.json` son la referencia histórica de 1.0. Usar `online-preview*.json` para revisar el comportamiento en línea de 1.2. El [reporte de estación](../evidence/admin-report.json) utiliza únicamente datos sintéticos.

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
node tests/expiry.mjs
node tests/handoff.cjs
node tests/online.cjs
$env:WT_EXIT = '1'
node tests/online.cjs
Remove-Item Env:WT_EXIT
```

La prueba Firebase crea recursos de ensayo aleatorios y tres identidades anónimas. Al finalizar, los elimina. Verifica 86 decisiones de acceso. Incluye los 54 casos de la versión anterior y 32 casos de sala con resultados de dos pases. La prueba de vuelo comprueba tres navegadores, autorización explícita, rechazo del cupo adicional, cierre del enlace, una ronda y saldo final de ambos dispositivos. La prueba en línea simula una persona con teclado y otra con pantalla táctil. Comprueba que una tercera no pueda entrar, compara los puntajes finales y prueba el canje por separado. La variante `WT_EXIT` retira a J2 y comprueba que J1 siga en práctica.

La versión 1.2 añade `tests/reader.test.mjs` y `tests/reader-evm.test.mjs`. Se prueban respuestas simuladas y una conexión al bytecode local. La red de prueba se identifica de manera sintética. La prueba `tests/report.cjs` compara el CSV de la estación con seis pases simulados, cinco activos y dos rutas completas. No contiene nombres. Ver [evidencia](../evidence).

Para repetir en una Preview autorizada del laboratorio, define `WT_DEMO_URL` con el origen HTTPS, sin ruta. Ejecuta `node tests/simulator.cjs`, `node tests/web.cjs`, `node tests/online.cjs` y `node tests/qr.cjs`. La prueba QR usa una sala de ensayo, lee la URL del enlace que alimenta el QR y confirma el regreso del mismo pase. El puntaje de Cazaluces en esa prueba es sintético.

## Cómo interpretar los resultados

La calculadora es independiente de la batería de la aplicación. Para comprobarla ejecuta `node scripts/calculadora.mjs` y `node tests/calculadora.cjs`. Se revisan cinco anchos entre 320 y 1.440 píxeles, los tres escenarios, costos, validaciones y la ausencia de solicitudes externas.

- Los escenarios de lógica, combinaciones de diseño, llamadas al contrato y pruebas de acceso son unidades distintas. No se deben sumar para declarar personas, tracción o concurrencia.
- La prueba de red usa dos contextos de navegador separados en un mismo equipo. No comprueba dos operadores móviles, calidad de una cámara física, diversidad de iluminación ni asistencia a una feria.
- La demora aplicada en las pruebas de sincronización es artificial. No representa una medición de la red del recinto.
- El reporte de bytes observados incluye solo los mensajes identificados por la prueba. Excluye el protocolo de transporte y los recursos de la web. No sirve para facturar.
- El puntaje, la cantidad de pases y las ráfagas del ensayo dependen de la velocidad de cada navegador. La igualdad del resultado entre J1 y J2 es el criterio.
- Queda pendiente el ensayo de terreno con dos personas, luz frontal, un teléfono con datos móviles, un segundo proveedor, un gesto que cruza el centro y una salida inesperada. Repetir con y sin cámara. Medir cuánto demora entrar y cuántas parejas terminan sin ayuda.
