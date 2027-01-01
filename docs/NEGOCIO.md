# Modelo de negocio y capacidad

Abre la [calculadora de feria](calculadora.html) en un navegador desde tu copia del repositorio. Para crear una versión sin recursos externos ejecuta `node scripts/calculadora.mjs`. La copia se genera en `artifacts/Welcome-Trip-1.2-Calculadora.html`. El ejercicio no usa cuentas, registros de asistentes ni datos de producción.

**Decisión que conviene tomar.** Ofrecer una activación pagada de una jornada con tres puestos en una feria pequeña. La [Feria Navideña de El Tabo de 2025](https://eltabo.cl/ven-a-la-gran-feria-navidena-de-el-tabo-2025/) se realizó durante cinco días y sirve como ejemplo del tipo de operación que podría necesitar continuidad. No existe acuerdo con la municipalidad. [Fomento Productivo](https://eltabo.cl/oficina-de-fomento-productivo/) es una posible vía de conversación.

## Business Model Canvas

Estructura basada en [Strategyzer](https://www.strategyzer.com/library/the-business-model-canvas). Cada bloque es una hipótesis de trabajo.

1. **Socios clave**. Organizadores de ferias, productoras, locatarios y espacios culturales. Buscar un aliado que aporte recinto y pantalla. Acuerdos por confirmar.
2. **Actividades clave**. Preparar la ruta, montar la estación, moderar saludos, acompañar a las duplas y devolver un informe en 48 horas.
3. **Recursos clave**. Juegos propios, personajes, operador, computador y pantalla. Cámara opcional, QR impreso y conectividad de respaldo.
4. **Propuesta de valor**. Una bienvenida que presenta a dos personas y les da una meta en 45 segundos. El visitante se lleva una mascota jugable. El organizador puede medir cuántos pases recorrieron dos puestos y ofrecer visibilidad a los expositores.
5. **Relación con clientes**. Diseño de la ruta con el organizador, capacitación breve, soporte en terreno y revisión de resultados tras la feria.
6. **Canales**. Venta directa a productoras y municipios. Mostrar la demo en 90 segundos y ofrecer un piloto acotado con tres puestos.
7. **Segmentos de clientes**. Paga quien organiza la feria o contrata la activación. El visitante juega gratis. Los puestos participan como anfitriones de la ruta o auspiciadores.
8. **Estructura de costos**. Personal, preparación, transporte, equipos, impresión y soporte por evento. Mantención, ventas y servicios digitales cada mes.
9. **Fuentes de ingresos**. Tarifa por jornada. Probar adicionales por diseño de personajes o videos de puestos. Excluir del escenario base los auspicios, premios, ventas de activos y aportes del grant.

## Una jornada en pesos chilenos

Suponemos que el recinto aporta la pantalla y que el costo de personal cubre diez horas de preparación y operación a CLP 11.000. Los siguientes montos son ejemplos internos antes de impuestos, sin cotizaciones ni ventas comprometidas. Valida costos laborales, arriendo local, desplazamientos e impuestos para cada fecha.

- Precio base de CLP 350.000. Costo variable de CLP 220.000 por jornada. Incluye CLP 110.000 de trabajo, CLP 35.000 de traslado, CLP 45.000 de equipos y CLP 30.000 de materiales y soporte.
- Gasto fijo supuesto de CLP 260.000 al mes, con CLP 150.000 de mantención, CLP 80.000 en ventas y administración y CLP 30.000 para servicios digitales. Ajustar al uso real de infraestructura, al tipo de cambio y a la cotización.
- Contribución de CLP 130.000 por jornada, equivalente al 37,1 % del precio. Con dos jornadas se cubren los gastos fijos y con tres quedan CLP 130.000 antes de impuestos. A 500 visitas equivale a CLP 700 por visita para el comprador. Si completa la ruta el 30 %, el costo por pase con dos puestos es aproximadamente CLP 2.333.
- Un evento de cinco jornadas al precio base sumaría CLP 1.750.000 en ventas. Si fuera la única actividad del mes y no hubiera economías de escala, los costos variables serían CLP 1.100.000 y el resultado ilustrativo CLP 390.000. Los descuentos por varios días deben evaluarse antes de cotizar.

| Precio | Costo variable | Contribución | Jornadas para cubrir fijos | Resultado con tres jornadas |
| ---: | ---: | ---: | ---: | ---: |
| 280.000 | 220.000 | 60.000 | 5 | -80.000 |
| 350.000 | 220.000 | 130.000 | 2 | 130.000 |
| 425.000 | 220.000 | 205.000 | 2 | 355.000 |
| 350.000 | 270.000 | 80.000 | 4 | -20.000 |

Contribución = precio menos costo variable. Equilibrio = gasto fijo dividido por contribución y redondeado hacia arriba. Si la contribución es cero o negativa, aumentar el número de jornadas no resuelve el problema.

## Capacidad y servicios

### Escenario de la versión 1.3

El [modelo reproducible](../scripts/capacity.mjs) construye en memoria una sala con identificadores ficticios de 28 caracteres, apodos de 11, dos puestos, dos sellos, un resultado de Cazaluces y un acumulado de dupla por pase. Con 500 pases el JSON compacto ocupa 182.431 bytes, de los que 63.502 corresponden a los dos grupos de resultados. Se excluyen mensajes, sesiones por enlaces, protocolos, descargas repetidas y metadatos del servicio. Este número describe un ejemplo serializado. Para definir presupuesto hay que medir el uso facturado del proyecto.

Con una conexión de estación, una por teléfono y cuatro minutos por teléfono en línea, el [mismo modelo](../evidence/1.3/capacity.json) estima los siguientes máximos para 500 llegadas uniformes.

| Tiempo de ingreso | Máximo simultáneo estimado | Comparación con las 100 conexiones de Spark |
| --- | ---: | --- |
| 4 horas | 10 | Bajo el límite |
| 60 minutos | 35 | Bajo el límite |
| 30 minutos | 68 | Margen de 32 conexiones |
| 15 minutos | 135 | Supera el límite |
| Al mismo tiempo | 501 | Supera el límite |

En la feria real, los mensajes, conexiones desde otras pestañas, permanencias largas y ráfagas de invitados pueden cambiar estas cifras. Conviene partir con diez duplas escalonadas. Registrar el máximo de conexiones y de tiempo en fila antes de aumentar el aforo. La [documentación de límites](https://firebase.google.com/docs/database/usage/limits) distingue la concurrencia de la asistencia acumulada. El supuesto de cuatro minutos es un escenario, no el tiempo medido de cada visitante.

### Sensibilidad con sesiones más largas

- 500 visitantes durante cinco horas con diez minutos conectados equivalen a unas 17 conexiones de visitantes en promedio. Con un máximo supuesto de cuatro veces el promedio, una estación y diez duplas con su pase original todavía abierto, podrían coincidir 88 conexiones. Si se mantienen diez minutos y el flujo alcanza seis veces el promedio, serían 121. Son escenarios de dimensionamiento.
- Con 4 kB por pase como supuesto, 500 pases ocupan 2 MB de registros básicos. La descarga y la autenticación son límites independientes. Un grupo de 500 jugando 45 segundos en una única estación de a dos requiere al menos 250 rondas. A 60 segundos por turno con cambio de dupla son 250 minutos y hay poco margen para filas. En cinco horas con una ocupación de 80 % caben 240 duplas o 480 personas. Añadir estaciones o juego remoto para la demanda alta.
- [Firebase Spark](https://firebase.google.com/docs/database/usage/limits) permite 100 conexiones simultáneas por base. [Precios RTDB](https://firebase.google.com/pricing) muestra 1 GB almacenado y 10 GB mensuales de descarga en Spark. Blaze contempla inicialmente 1 GB almacenado y 360 MB al día de descarga al consultar el tarifario. Los excedentes de referencia son USD 5 por GB almacenado y USD 1 por GB descargado. [Facturación](https://firebase.google.com/docs/database/usage/billing) incluye costes de conexión y protocolo. No extrapolar los bytes de una partida como consumo total de Firebase.
- [Firebase Authentication](https://firebase.google.com/docs/auth/limits) publica 100 cuentas nuevas por hora por IP. Una red compartida o un operador móvil podría agrupar usuarios. Medir fallos de alta y coordinar con el proveedor cualquier necesidad de cuota adicional. Respetar límites y tener un modo de demostración local.
- [Privy](https://www.privy.io/pricing) muestra gratis 0–499 usuarios activos mensuales y un tramo Core desde USD 299 al mes. Confirmar plan al acercarse a 500 personas autenticadas. Distinguir asistentes de usuarios que solicitan una billetera. [Vercel](https://vercel.com/pricing) muestra un valor de referencia Pro de USD 20 al mes, sujeto a uso y condiciones. Verificar el plan para uso comercial antes de cotizar.
- El piloto en Fuji requerirá AVAX de prueba. No presupuestar un mercado secundario. Antes de considerar producción, medir el gas real, fijar un tope de patrocinio por canje y revisar permisos y soporte.

## Decisión para el siguiente piloto

Conseguir al menos una cotización de equipos y entrevistar a tres organizadores. Probar primero con uno dispuesto a pagar un precio que cubra el costo de una jornada y parte del costo mensual. Medir tiempo de espera, tasa de recorrido y regreso al segundo juego. Conservar el proyecto centrado en ferias aunque los canjes sean bajos. Si no hay interés en volver, revisar primero la diversión y la propuesta de Brisa.
