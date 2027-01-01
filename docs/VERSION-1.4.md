# Welcome Trip 1.4 · La mascota después de la feria

**Corte del 1 de enero de 2027, Chile.** Esta Preview permite entrar a la feria, ganar una mascota local y jugar sin entregar datos de contacto. Se implementó un segundo camino de canje para que la misma persona pueda volver desde otro equipo. La aplicación de Privy y la publicación en Fuji siguen pendientes. No existe ningún canje público atribuible a esta versión.

[Abrir estación de ensayo](https://welcome-trip-brisa-7p1fyx.vercel.app/?prueba=qr) · [Abrir el vuelo](https://welcome-trip-brisa-7p1fyx.vercel.app/brisa.html) · [Operar entregas](https://welcome-trip-brisa-7p1fyx.vercel.app/entregas.html) · [Guía de activación](RECUPERACION.md)

## Qué probamos

Dos celulares simulados enviaron sus personajes a una estación de la Preview conectada a Firebase. Jugaron juntos 45,56 segundos y activaron ambos pases. Tras recargar el computador apareció la misma sala, con una sola ronda en la bitácora. Uno de los pases solicitó la entrega adicional. La estación la autorizó una vez y rechazó una segunda entrega. Cerramos la sala y abrimos dos navegadores limpios. El primero volvió con Brisa. El segundo, con otra identidad, obtuvo a Rotor. El juego del regreso hizo **cero consultas a Firebase**.

El flujo usó el formulario del juego, un adaptador para el código de correo, credenciales firmadas de ensayo, la lógica real del verificador con una clave pública de prueba y el contrato compilado en una máquina virtual. Las sustituciones se hacen dentro de los navegadores automatizados. La publicación no contiene un método para simular una sesión. No se envió correo, no se contactó una cuenta de Privy y no se firmó ninguna transacción pública.

| Comprobación | Resultado y evidencia |
| --- | --- |
| Juego y estación | [19 bloques locales](../evidence/1.4/qa-local.json) con [51 pruebas unitarias](../evidence/1.4/unit-14.txt), sin fallas. [Partida en la Preview](../evidence/1.4/dupla-preview.json) e [informe del cierre](../evidence/1.4/cierre-preview.json). |
| Permisos | [109 comprobaciones de Firebase](../evidence/1.4/firebase.json) contra el proyecto de laboratorio, incluidas las restricciones de acceso al canje. |
| Lectura de QR | [Cinco combinaciones](../evidence/1.4/scan-qr.json) de estación o proyector. Un lector independiente decodificó los píxeles y el pase se registró desde esa dirección. No se probó una cámara física. |
| Canje, salida y recuperación | [Ensayo aislado](../evidence/1.4/brisa-return.json) y [recorrido en la Preview](../evidence/1.4/brisa-trip-preview.json) con Firebase real. El visitante pudo cerrar sesión y otra cuenta no heredó la mascota. Ante una falla de red, se dejó de reconocer el saldo anterior. |
| SDK de Privy | [Carga del módulo real en Preview](../evidence/1.4/privy-import-preview.json). En [otra prueba local](../evidence/1.4/privy-outage.json) se inició el SDK aislado, con un identificador ficticio y las conexiones externas bloqueadas. La página avisó de la demora y el vuelo de invitado siguió disponible. |
| Contrato | [Ejecución en memoria](../evidence/1.4/brisa-contract.json). Se comprobaron los saldos siete días simulados después y 21 rechazos, incluidos canjes repetidos, red equivocada y recibos fallidos. |
| Nodo público de Avalanche | [Simulación de creación en Fuji](../evidence/1.4/brisa-preflight.json) con `eth_call`, bloque 63.674.930. El código devuelto coincidió con el compilado. Cero transacciones públicas. |
| Versión publicada | [26 archivos comparados](../evidence/1.4/preview-assets.json). Veinte coincidieron byte a byte. Seis HTML recibieron la barra de comentarios de Vercel al final. [El dominio estable](../evidence/1.4/alias-preview.json) se comprobó contra los mismos archivos. |
| Experiencia móvil | [320, 390 y 1366 píxeles](../evidence/1.4/brisa-web-preview.json), sin desborde. El vuelo de invitado no descargó Privy ni consultó Firebase o Fuji. |

Las tres cuentas anónimas de la última ronda y las dos de la prueba de QR se eliminaron. En una ejecución anterior se confirmó la eliminación de dos de tres cuentas. La restante no quedó identificada en los informes. Ahora la prueba conserva la identidad de cada cuenta solo en memoria hasta confirmar su eliminación. La sala de esa ejecución sí se cerró.

## Cómo se ve el regreso

| Vista pública con la configuración pendiente | Ensayo de recuperación con correo y red simulados |
| --- | --- |
| <img src="../evidence/1.4/brisa-preview-390.png" width="260" alt="Vuelo de invitado con Rotor"> | <img src="../evidence/1.4/brisa-ensayo-retorno.png" width="260" alt="Regreso simulado con Brisa"> |

El [QR de regreso](../evidence/1.4/qr-brisa.png) abre el segundo juego. Sirve para volver después de la feria. Durante la acreditación usa el QR dinámico de la estación, que contiene la referencia a la sala activa.

## Qué falta para aceptar el piloto

1. Crear la aplicación en Privy, habilitar correo, billetera integrada e Identity tokens. Autorizar el origen `https://welcome-trip-brisa-7p1fyx.vercel.app`. Validar el envío de un código con una persona que haya aceptado participar.
2. Financiar la billetera dedicada con AVAX de prueba y publicar [BrisaFuji](BRISA-FUJI.md) desde [Entregas](https://welcome-trip-brisa-7p1fyx.vercel.app/entregas.html). Guardar el comprobante de red y comprobar el emisor. El proyecto no recibe llaves privadas.
3. Configurar la Preview y su dominio estable. Verificar un canje completo en Fuji, el saldo de una unidad y el rechazo de duplicados. Comprobarlo otra vez desde una red móvil después de cerrar la sala. Confirmar que otra cuenta no conserva el acceso. Documentar incidentes sin publicar el correo, el código de la sala o el historial de una persona.
4. Antes de invitar a una feria, cronometrar la revisión manual de solicitudes y definir quién respaldará al emisor. Revisar costos y límites del [plan de Privy](https://www.privy.io/pricing) para el número esperado de personas autenticadas. Las entradas como invitado no inician sesión con Privy.

El saldo pertenece a una dirección en una edición de contrato específica. La continuidad depende de la cuenta y del estado de la red de pruebas. El personaje, los objetos restantes y los récords locales quedan en el equipo anterior.

## Reproducir y revisar

Sigue la [guía técnica](RECUPERACION.md) y la [distribución de laboratorio](DISTRIBUCION.md). Además de `pnpm qa`, ejecuta `node tests/privy-outage.cjs` para comprobar la caída del servicio y `node tests/return-qr.cjs` para validar el QR independiente. El ensayo con Firebase y las lecturas públicas se ejecutan por separado. El [informe de tamaño](../evidence/1.4/brisa-build.json) mide los archivos comprimidos sin cabeceras. La primera carga del SDK de acceso suma aproximadamente 464 KiB y se solicita solo al elegir correo.

La [Preview original](https://arcade-welcome-trip-j10ks4abk-alphadocere-gmailcoms-projects.vercel.app/brisa.html) contiene el código del commit `8713b47adec244a13431c1a8c37d50a695817fc4`. Esta publicación se preparó por separado de producción. La evidencia posterior y los controles de limpieza están en la misma rama. Cuando se active el piloto, conserva el mismo dominio de acceso móvil para Privy y actualiza la referencia a la Preview correspondiente.
