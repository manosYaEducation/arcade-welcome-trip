# Welcome Trip 1.5 · Cinco evaluaciones para el Mini Grant

**Recomendación para el proyecto** · Mantener la solicitud de US$8.000 y llevar a una revisión técnica el caso de Brisa. Para defender el presupuesto, la evidencia más útil ahora sería un canje real en Fuji que sobreviva al cierre de la sala y una fecha con un anfitrión en Chile. Agregar más personajes puede esperar.

**Qué cambió desde la 1.4.** Alguien que llega por primera vez puede ver a dos personajes pasarse la luz, hacer que el servidor recalcule una ronda de ejemplo y probar qué efecto tiene Brisa en otro juego. En el piloto podremos separar tres preguntas. ¿Se conocieron? ¿Pudieron jugar solos? ¿Volvieron cuando la feria había terminado?

[Probar en español](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html) · [English demo](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html?lang=en) · [Informe técnico](REVIEW-1.5.md) · [Pauta de terreno](PILOTO-1.5.md)

## Cómo leer los cinco dictámenes

Ejercicio de revisión crítica del equipo, con cinco especialidades del ecosistema Avalanche. Son simulaciones basadas en fuentes públicas y pruebas propias. Ninguna persona de Ava Labs, Avalanche Foundation o Team1 revisó ni respaldó estos dictámenes. Los criterios de corte son propuestas de Alpha Docere. No estiman una probabilidad de adjudicación.

Se conserva la escala interna de [la revisión anterior](EVALUACION.md). El nivel 0 corresponde a una hipótesis, el 1 a una función demostrable, el 2 a una prueba controlada repetible y el 3 a validación externa con personas reales. Cada fila mide una pregunta acotada. El nivel no se suma. Un ensayo con un nodo público sigue siendo controlado.

| Especialidad y pregunta evaluada | 1.4 | 1.5 | Decisión para el proyecto |
| --- | --- | --- | --- |
| 1. Financiamiento · ¿Puede un evaluador repetir por sí mismo lo que se promete hoy? | 1 | 2 | Compartir la demo y el alcance verificable. |
| 2. Ingeniería Avalanche · ¿Lee otro juego el contrato exacto de Brisa con un control negativo en Fuji? | 1 | 2 | Pasar al piloto de testnet con firma del administrador. |
| 3. Seguridad y acceso · ¿Se recupera un derecho tras cerrar la sala? | 2 | 2 | Mantener la prueba acotada hasta verificar correo y canje reales. |
| 4. Diseño de juegos · ¿La mascota cambia el juego sin alterar el puntaje común? | 1 | 2 | Observar a diez duplas nuevas antes de sumar contenido. |
| 5. Comunidad y negocio · ¿Hay un organizador dispuesto a repetir y pagar? | 0 | 0 | Conseguir una prueba de interés y medir encuentros. |

La última fila se refiere a la disposición a pagar. Tener redes de contacto, obtener un premio o contar con un panel no valida una venta.

## 1 · Evaluación de financiamiento y aporte al ecosistema

**Objeción.** Una feria puede operar con Firebase. Si la credencial solo vive en los juegos del creador, ¿qué obtiene otro equipo que construye sobre Avalanche al apoyar este desarrollo?

**Lectura.** La respuesta defendible es un ejemplo reutilizable de una recompensa ganada en una experiencia presencial que conserva una función después del cierre. El alcance inmediato son dos juegos de Alpha Arcade. Un tercero debería poder probar el lector sin tener que conocer la base de asistentes, contratar al equipo o montar la feria. El premio de Ideathon Chile es un antecedente del equipo. No mide uso ni asegura selección.

**Mejora concreta.** La [entrada bilingüe](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html?lang=en) permite revisar el juego en menos de dos minutos, sin iniciar sesión. El botón de ejemplo envía la versión y 2.700 muestras de botones al servidor. En la [prueba de la Preview](../evidence/1.5/review-preview.json), este recalculó 19 pases de luz, 9 encendidos y 710 puntos. El navegador rechazó una respuesta con un punto de diferencia. No se acreditó a ningún visitante con esa ronda.

**Qué pediría antes de la segunda entrega.** Que una persona ajena al proyecto siga la [guía bilingüe](LECTOR.md) en una copia limpia. Debe obtener Brisa para una cuenta con saldo, Rotor para otra sin saldo y un aviso claro si la red falla. Registrar tiempo, obstáculos y el ejemplo publicado con autorización. Es posible hacer esta prueba con código de Alpha Arcade sin integrar juegos de terceros.

**Decisión presupuestaria.** Mantener los tres hitos. Un alza al tope requiere un alcance adicional cotizado, por ejemplo una segunda sede con compromiso por escrito. No hay una sede confirmada en esta revisión.

Fundamento público en el [programa Team1](https://www.team1.network/grants), el [anuncio de septiembre de 2026](https://www.team1.blog/p/team1-builder-grants-backing-the) y la [guía para postulaciones de Avalanche Academy](https://build.avax.network/academy/entrepreneur/fundraising-finance/10-grants/02-success-criteria). La guía sirve de orientación general.

## 2 · Evaluación de ingeniería Avalanche

**Objeción.** Un simulador de saldo puede estar usando otro contrato o devolver siempre la mascota. Eso deja sin responder si el objeto realmente se puede leer fuera de la sala.

**Mejora concreta.** [EnsayoPiloto.sol](../contracts/EnsayoPiloto.sol) crea la misma implementación de [BrisaFuji](../contracts/BrisaFuji.sol) durante una llamada de lectura. Un lector separado consulta solo el saldo ERC-1155 de la edición 1. El cliente compara la red, el bloque, la hora y las huellas de creación y ejecución. Usa una identidad temporal de ensayo y no conecta una billetera del visitante.

**Prueba favorable y controles.** En el [bloque 63.677.785](../evidence/1.5/pilot-proof.json) de Fuji C-Chain, la cuenta A pasó de cero a una Brisa y la B se mantuvo en cero dentro de la simulación. Fallaron la reutilización del permiso para otro pase, el segundo canje y la entrega desde otro emisor. La [prueba en navegador](../evidence/1.5/fuji-browser-preview.json) vuelve a consultar la red.

**Límite crítico.** `eth_call` descartó los cambios. Hay cero transacciones y cero canjes persistentes atribuibles a esta prueba. No existe una dirección de contrato del piloto que un tercero pueda consultar hoy. La hora y el bloque proceden del nodo elegido. Este ensayo tampoco prueba que haya ocurrido una partida.

**Condición para avanzar.** Publicar la edición desde una billetera exclusiva del proyecto en Fuji, comprobar red 43113, código, emisor y dominio desde otro cliente. Obtener una entrega consentida con saldo 1, reproducir el rechazo de una segunda entrega mediante simulación, comprobar saldo 0 en la cuenta de control y repetir la lectura con la sala eliminada. Documentar la dirección del contrato y un ejemplo autorizado de testnet, sin vincularlo a una persona de la feria.

Referencias de [C-Chain](https://build.avax.network/docs/rpcs/c-chain), [eth_call](https://build.avax.network/docs/rpcs/c-chain/eth/eth_call) y el [estándar ERC-1155](https://eips.ethereum.org/EIPS/eip-1155).

## 3 · Evaluación de seguridad, identidad y acceso

**Objeción.** Si la cuenta por correo falla, un visitante puede quedarse sin jugar o interpretar que su mascota local ya está respaldada. Una firma válida tampoco certifica que una persona haya jugado. Un organizador con control del emisor sigue teniendo poder sobre las entregas.

**Mejora concreta.** El invitado puede volar con Rotor. El ensayo de [caída de Privy](../evidence/1.5/privy-outage.json) inicializa el SDK, bloquea las solicitudes externas y comprueba que sigue disponible el vuelo sin cuenta. La entrega y la decisión de participar en el seguimiento son acciones distintas. Para volver a jugar con Brisa basta el derecho verificado. El comprobante de investigación queda a elección del adulto.

**Qué se comprobó.** En la [prueba controlada de regreso](../evidence/1.5/brisa-return-study.json) se usaron credenciales sintéticas y una red en memoria. Tras cerrar la sala, un navegador nuevo recuperó una Brisa, otra cuenta quedó sin ella y el segundo juego hizo cero consultas a Firebase durante el regreso. Salir antes de tiempo no ofreció una firma. El vuelo completo permitió descargar una declaración voluntaria. Cero correos reales y cero transacciones públicas.

**Riesgo abierto.** La [declaración firmada](../src/pilot/cards.js) permite recuperar la dirección de quien controla la cuenta. Los bloques de referencia pueden ser antiguos. La firma no demuestra por sí sola la hora de firma, que una persona estuvo presente, ni que terminó el vuelo. El juego puede modificarse en el cliente. El emisor revisa la participación y debe rechazar solicitudes dudosas. El recálculo opcional de botones aún no está vinculado a cada canje, y la cámara requiere supervisión.

**Corte de aceptación.** Completar un acceso real por correo en dos equipos, verificar una cuenta vacía, cancelar una firma, simular caída del nodo y probar que se puede seguir como invitado. Antes de automatizar entregas, ligar la partida a una autorización de un solo uso emitida por el servidor, con vencimiento y revisión de duplicados. Hasta entonces, mantener aprobación manual y límites por jornada. Para declarar vuelos efectivamente jugados, acompañar la señal firmada con una observación consentida o validación independiente.

Fundamento en las [firmas de datos de Privy](https://docs.privy.io/wallets/using-wallets/ethereum/sign-typed-data), las consideraciones de reutilización de [EIP-712](https://eips.ethereum.org/EIPS/eip-712) y las [reglas del proyecto](../SECURITY.md).

## 4 · Evaluación de diseño de juegos y retorno

**Objeción.** Si Brisa solo cambia la apariencia del vuelo, un coleccionista podría retirar la mascota y no volver jamás. Si da puntos extra, el ranking termina premiando la creación de una cuenta.

**Mejora concreta.** En [Vuelo de Brisa](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/fuji.html), atrapa una conchita, atraviesa el aro dorado y enciende hasta tres faros en 30 segundos. Si se escapa el aro, vuelve a aparecer con la misma carga. El aro no agrega puntos. La ruta de tres faros también se puede jugar con una Brisa obtenida localmente, sin correo. Con Rotor sigue disponible el vuelo común.

**Qué se comprobó.** [15.000 vuelos sintéticos](../evidence/1.5/beacon-stress.json) cubrieron 5.000 secuencias de objetos y cinco intervalos de actualización. En cada secuencia voló una Brisa con ayuda del programa de prueba, un Rotor con entradas idénticas y una Brisa inmóvil. El programa guio a Brisa hasta los tres faros 5.000 veces, la inmóvil no encendió ninguno y en los 5.000 pares el puntaje coincidió. El control automático conoce las posiciones exactas de los objetos. Esto prueba que la misión es alcanzable y que puntúa de forma pareja ante los mismos movimientos. La dificultad y el atractivo siguen abiertos.

**Prueba en la feria.** Observar las primeras diez duplas nuevas que acepten, en su primer intento, sin dar instrucciones durante los primeros 15 segundos salvo que pidan ayuda. Objetivo interno de ocho primeros pases sin ayuda. Si son menos, simplificar la indicación de quién sube la mano. Si una dupla pide ayuda, prestarla y registrar el intento como asistido. Contar los abandonos por separado. Invitar a quienes quieran a volver al día siguiente. Medir el vuelo posterior con evidencia y preguntar qué los motivó.

La referencia de [juegos con objetos persistentes en Avalanche](https://www.avalanche.com/about/blog/legendary-mmorpg-maplestory-comes-to-avalanche) permite plantear la hipótesis de utilidad. No extrapolamos sus cifras ni su economía a una feria chilena.

## 5 · Evaluación de comunidad, operación y negocio en Latinoamérica

**Objeción.** Quinientas entradas a una feria no equivalen a quinientas personas jugando, a contactos nuevos ni a una disposición de pago. Una estación sin tiempo para moderar, validar canjes o atender a la siguiente dupla puede generar una fila larga.

**Mejora concreta.** El [panel del piloto](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/piloto.html) permite registrar cuántas duplas respondieron voluntariamente que recién se conocían y, de forma independiente, cuántas pudieron pasarse la luz sin ayuda. Se carga un cierre local y se contrastan canjes y declaraciones de regreso. Una sala de ensayo queda marcada y excluida. La ausencia de medición queda en blanco. La [prueba con datos inventados](../evidence/1.5/piloto-preview.json) descartó cuatro vuelos y dos duplicados. El informe incluye totales y evita publicar direcciones, firmas o contactos.

**Operación.** Un turno de 45 segundos y un relevo supuesto de 30 segundos dan como máximo 48 duplas por hora, o 96 lugares ocupados si todo funciona y nadie repite. Quinientos lugares exigirían más de cinco horas a ese ritmo ideal. El volumen de la feria puede ser mayor porque hay puestos y una plaza sin turno. Si cada entrega tarda 45 segundos, 15 canjes requieren 11 minutos y 15 segundos adicionales de atención. Separar la fila de canje de la pantalla, medir la espera y usar otra persona para observar o validar.

**Venta a validar.** Según el [modelo interno](NEGOCIO.md), una jornada a CLP 350.000 con CLP 220.000 de costos variables deja CLP 130.000 antes de costos fijos e impuestos. Con CLP 260.000 de gastos fijos mensuales se cubren justo con dos jornadas. Si se suma un segundo apoyo por CLP 55.000, la contribución cae a CLP 75.000 y se requieren cuatro jornadas. Son supuestos para conversar con un organizador. Aún falta cotizar y validar una venta.

**Próxima decisión.** Proponer una prueba en Santiago con tres puestos y entregar el resumen inicial en 48 horas, seguido de una actualización cuando termine la ventana de siete días. Pedir al anfitrión fecha, responsable, pantalla y un rango de precio aceptable para repetir. Recién después explorar Mendoza con las redes de Mauro, entre ellas AI Weekend, Cuyo Connect y Andes Tech. Son vías de contacto por explorar. No hay acuerdos de sede, financiamiento o patrocinio confirmados.

La prioridad territorial se apoya en el trabajo público de [Team1 LatAm](https://www.team1.network/chapters/latam) y su [historia de organización local](https://www.team1.blog/p/team1-latam-where-a-global-movement). El valor distintivo que hay que poner a prueba frente a un pasaporte QR convencional es la conversación entre personas que recién se conocen y el regreso a jugar después.

## Decisión de financiamiento y responsabilidades

[Team1 describe](https://www.team1.blog/p/team1-builder-grants-backing-the) los Mini Grants como abiertos, globales y continuos. El tope publicado es [US$10.000](https://www.team1.network/grants). La membresía y el Accelerator siguen procesos distintos. La información pública no garantiza elegibilidad ni selección individual. Declararía el segundo lugar del Ideathon Chile y consultaría cómo clasificar el premio, sin asumir que fue financiamiento previo de la Foundation.

| Etapa propuesta | Entrega exigible | Supuesto de trabajo y gastos | US$ |
| --- | --- | --- | ---: |
| 1 · Semanas 1–3 · Ingeniería y administrador | Privy real, una edición Fuji, un canje verificable, control de duplicado, rechazo voluntario y validación de partida asociada al canje. | 90 h × 40 + 400 de pruebas de integración y operación | 4.000 |
| 2 · Semanas 4–5 · Segundo juego | Recuperación independiente, controles negativos y una persona externa capaz de seguir el ejemplo bilingüe. | 55 h × 40 + 200 de pruebas en equipos distintos | 2.400 |
| 3 · Semanas 6–8 · Producción y anfitrión | Piloto en Chile antes de terminar la semana 7, revisión de la ventana completa y publicación de costos, resultados y brechas. | 24 h × 40 + 640 de operación, traslados y materiales | 1.600 |
| **Total propuesto** | **Ocho semanas** | **169 h × 40 + 1.240** | **8.000** |

Las horas y gastos son un desglose para planificar, sujeto a cotizaciones y aceptación de Team1. El calendario de desembolsos corresponde al programa. El piloto busca 50 credenciales con una partida completa, 15 entregas voluntarias verificadas a adultos y 5 participantes con regreso al segundo juego entre los días 1 y 7. El panel entrega una señal de regreso firmada por billetera. Un regreso jugado requiere corroboración adicional. Si falta un recinto, publicar un ensayo controlado separado y explicar la brecha. No convertir pruebas automáticas en cifras de público.

**Siguiente evidencia que realmente movería la decisión.** Un recibo de testnet de una cuenta del equipo, un video continuo con la sala cerrada y la mascota restaurada en otro equipo, y un anfitrión que confirme una fecha. Para el informe público, usar cuentas de demostración y ocultar correos, códigos de acceso, invitaciones y direcciones de participantes.
