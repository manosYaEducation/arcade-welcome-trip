# Welcome Trip 1.3 · De la feria al segundo juego

En una feria, dos personas que recién se conocen coordinan dos controles durante 45 segundos. Con dos encendidos ganan acceso a Brisa, una gaviota que pueden usar en **Vuelo de Brisa**. Hay una pregunta que vale la pena validar con Avalanche. ¿Volverá alguien otro día si su mascota puede acompañarlo sin depender de la estación que la entregó?

## Recorrido de evaluación

![Prueba de los dos pases en Avalanche Fuji](fuji.png)

1. Abre [la prueba de Fuji](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/fuji.html) o su [versión en inglés](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/fuji.html?lang=en). Selecciona **Probar los pases en Fuji**, compara A y B y juega con cada compañero. Puedes descargar el JSON y consultar [las fuentes Solidity de la prueba](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/js/contratos.txt). Al repetirla verás un bloque distinto.
2. En [el arcade](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/arcade.html), elige **Teclado o táctil**. Pasen la chispa alternando W y flecha arriba. Cuando llegue al centro, mantengan las dos teclas presionadas. Repitan el ciclo. Al terminar pueden solicitar **Comprobar la partida en el servidor**. El cálculo toma los controles de la ronda y desconoce el puntaje mostrado.
3. Para probar el ingreso abre [una sala de ensayo](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/?prueba=qr) en el computador. Usen el QR desde dos celulares con apodos de prueba. Envíen sus personajes, pulsen **Jugar en pareja** en la estación y completen la ronda. Cada teléfono puede abrir **Brisa y mis juegos** después de encender el faro dos veces. La práctica y los anfitriones quedan fuera del registro de duplas móviles.
4. En el computador, recarga la estación. Revisa que el QR, los pases, los sellos y el progreso de las duplas se mantengan. Abre **Administrar → Resumen → Historial JSON**. Tras cerrar la sala, elige el cierre anterior en el selector y descarga su archivo. Evita cerrar la pestaña de ensayo antes de descargarlo.
5. Usa [el simulador de feria](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/?prueba=1#pruebas) para entrenar al equipo sin abrir una sala en Firebase. Define el modo de la jornada antes de empezar el piloto. No sumes ensayos a la asistencia.

## Qué se ejecuta en cada lugar

| Lugar | Comprobación | Alcance |
| --- | --- | --- |
| Teléfono | ERC-1155 en una EVM local y segundo juego independiente de la puntuación | El almacenamiento del navegador permite reconstruir el pase. Una edición en otro dispositivo aún requiere el origen para el préstamo temporal. |
| Estación y Firebase de ensayo | Una operación actualiza los dos pases. Los visitantes no pueden listar resultados ni escribirlos. | Las reglas protegen el acceso. La estación todavía es una fuente de confianza. |
| Función de Vercel | Reproduce 2.700 estados de botones. Devuelve puntos, pases, encendidos, racha y meta, sin recibir el resultado declarado. | Está disponible para la dupla local con botones. No verifica identidad ni presencia. Una secuencia se puede repetir y no autoriza canjes. |
| Nodo de Avalanche Fuji | Ejecuta dos contratos en una simulación `eth_call`. El lector ve A = 1 y B = 0. Se exige el rechazo de otra entrega a A y de un emisor sin permiso. | Cuentas de ejemplo. El nodo descarta el estado. No hay dirección persistente, transacción, tenencia, aval de un tercero ni vínculo con el pase del visitante. |

## Secuencias

```mermaid
sequenceDiagram
    participant A as Celular A
    participant S as Estación
    participant F as Firebase
    participant B as Celular B
    participant V as Verificador opcional
    A->>F: Enviar pase anónimo
    B->>F: Enviar pase anónimo
    F-->>S: Pases habilitados
    S->>S: Ronda en pareja de 45 s
    S->>F: Actualizar ambos acumulados en una operación
    alt Ambos pases válidos
        F-->>A: Solo el resultado propio
        F-->>B: Solo el resultado propio
        F-->>S: Confirmación de la escritura
    else Falló una validación
        F-->>S: Ningún resultado escrito, permitir reintento
    end
    opt Aceptan recalcular una ronda de botones
        S->>V: Versión y estados de los dos controles
        V-->>S: Resultado calculado sin credenciales
        S->>S: Comparar con el resultado visible
    end
```

```mermaid
sequenceDiagram
    participant U as Evaluador
    participant W as Prueba de Fuji
    participant N as Nodo público
    participant E as Ensayo en memoria del nodo
    U->>W: Probar los pases
    W->>W: Revisar la huella del binario
    W->>N: eth_chainId y eth_blockNumber
    W->>N: eth_call en el bloque indicado
    N->>E: Crear BrisaPrueba y LectorDeVuelo
    E->>E: Emitir a A, probar dos rechazos y leer A y B
    E-->>N: Respuesta, sin conservar cambios
    N-->>W: Ocho palabras ABI
    alt Red, bloque, saldos y restricciones correctos
        W-->>U: Elegir A o B, jugar y descargar evidencia
    else Respuesta inesperada o desconexión
        W-->>U: Aviso de verificación pendiente y vuelo con Rotor
    end
```

## Resultados controlados

La [comparación de la Preview](../evidence/1.3/preview-assets.json) confirmó 14 recursos idénticos a los de la carpeta de publicación y cuatro páginas con la barra de comentarios de Vercel añadida al final. Al clonar con Git, algunos saltos de línea cambian de CRLF a LF. El comparador informa ese caso aparte y exige que la huella remota coincida con el archivo publicado.

La [revisión del cierre](../evidence/1.3/revision-cierre.json) comprobó los totales y dejó una huella del JSON. Para repetirla, ejecuta `node scripts/check-history.mjs evidence/1.3/cierre-preview.json`. La sala de ensayo queda excluida del piloto.

La [batería local](../evidence/1.3/qa-local.json) terminó sus 16 etapas. Las [47 comprobaciones unitarias](../evidence/1.3/unit-results.txt) incluyen las dos pruebas del revisor de cierres. Cada fila mide una unidad distinta.

| Evidencia | Interpretación |
| --- | --- |
| [Lectura real en Fuji desde la Preview](../evidence/1.3/fuji-browser-preview.json) | Red 43113, bloque 63.673.392, dos rechazos previstos y cero transacciones. El JSON contiene la fecha del bloque y la huella SHA-256 del binario. |
| [Dupla en la estación](../evidence/1.3/dupla-preview.json) y [cierre agregado](../evidence/1.3/cierre-preview.json) | Un navegador de estación y dos contextos móviles, 45,5 segundos. Dos canjes locales y dos ingresos al segundo juego. Recarga del mismo QR y una ronda contabilizada. |
| [Entrada por QR](../evidence/1.3/scan-qr.json) | Decodificación de cinco capturas de estación y proyector entre 720p y 1080p usando un lector independiente. Un contexto móvil ingresó con el enlace extraído de la imagen. |
| [Invitación remota](../evidence/1.3/online-preview.json) y [salida anticipada](../evidence/1.3/online-preview-salida.json) | Dos participantes sintéticos terminaron con 630 puntos y ocho encendidos, con un tercer cupo bloqueado. Al retirarse uno, el otro continuó en práctica. |
| [Préstamo de Brisa](../evidence/1.3/handoff.json) | Un tercer navegador quedó fuera. El invitado recibió un vuelo y terminó con saldo cero. El origen mantuvo su unidad. |
| [Recálculo](../evidence/1.3/replay-stress.json) y [prueba en Vercel](../evidence/1.3/preview-web.json) | 2.048 rondas sintéticas reproducidas localmente a ocho frecuencias. Cada comparación detectó un punto adicional. Una partida automatizada recorrió la función desplegada. |
| [Permisos](../evidence/1.3/firebase.json) y [vencimiento](../evidence/1.3/expiry.json) | 86 decisiones previstas en el laboratorio. Un enlace de vuelo fue rechazado a los 122 segundos. |
| [Carga de la plaza](../evidence/1.3/load-station.json) | 500 pases sintéticos, 400 activos y 18 en pantalla. Dos lecturas agrupadas de puntajes y una de metadatos. Se usan oyentes adicionales para altas y actividad. No se probaron 500 conexiones reales. |
| [Descarga a demanda](../evidence/1.3/lazy-preview.json) | Un visitante sin Brisa abrió el pasaporte y voló con Rotor sin solicitar la EVM de 949.657 bytes antes de compresión. La lectura explícita descargó la EVM una vez. |
| [Lógica](../evidence/1.3/stress.json), [editor](../evidence/1.3/qa-editor.json), [mural](../evidence/1.3/qa-mural.json) y [contrato en memoria](../evidence/1.3/qa-evm.json) | 12.288 escenarios reproducibles, 18.750 apariencias, 11.400 evaluaciones locales del mural y 1.539 operaciones de la EVM. Las 641 reversiones esperadas son parte de la prueba del contrato. |

La [primera ejecución desde Node](../evidence/fuji-readonly.json) y la lectura desde la Preview usan la misma huella de bytecode. Los informes son registros de pruebas propias. La verificación se puede repetir en un bloque nuevo. El nodo descarta cada ejecución. No hay un comprobante de transacción que consultar en un explorador.

Las pruebas con dos pases siguen el enlace que alimenta el QR. La prueba del lector decodifica capturas de la interfaz. Las pruebas de cámara usan video de ensayo y coordenadas sintéticas. La conectividad móvil, las condiciones de luz y la participación de personas se deben medir en terreno. Ninguna de estas cifras representa público externo.

Al cerrar una sala, Firebase puede avisar en consola que las escuchas anteriores perdieron permisos. La prueba de cierre confirmó que el álbum de la sala desaparece en ambos teléfonos y que el pase local se conserva. Un aviso de permisos durante una jornada activa merece revisión.

## Decisión para Team1

[Team1 publica una convocatoria abierta](https://www.team1.network/grants) de hasta USD 10.000 y [explica que valora el trabajo sostenido en Avalanche y la comunidad](https://www.team1.blog/p/team1-builder-grants-backing-the). El [Builder Hub](https://build.avax.network/grants/team1-mini-grants) es el punto oficial de postulación. La membresía previa no figura como requisito en las páginas públicas consultadas. El premio de Ideathon Chile se debe declarar y conviene consultar a Team1 cómo clasificarlo. El programa indica que el apoyo previo de la Foundation se considera en la evaluación. La decisión individual corresponde al comité.

Se mantienen como metas propuestas ocho semanas y USD 8.000. Estas metas del proyecto no son condiciones generales del programa.

| Tramo | Evidencia prevista antes de darlo por cumplido |
| --- | --- |
| Semanas 1 a 3 · USD 4.000 | Consentimiento de adultos, opción de seguir como invitado, acceso recuperable con Privy, validación de sesión y derecho único de canje en servidor, dirección de contrato publicada en Fuji, transacción exitosa y rechazo de un duplicado. |
| Semanas 4 y 5 · USD 2.400 | Eliminar la sala y desconectar el origen. En un dispositivo nuevo, recuperar la cuenta y leer el saldo desde Vuelo de Brisa. Probar una segunda cuenta sin saldo y una caída del proveedor. Publicar guía bilingüe. |
| Semanas 6 a 8 · USD 1.600 | Convocar una feria en Chile o identificar claramente una prueba controlada. Medir 50 pases que terminen una ronda, 15 canjes voluntarios de adultos y 5 titulares distintos que vuelvan al segundo juego en otro día entre los días 1 y 7. Informar costos, abandonos y brechas. |

Para el piloto, elegir una sede con responsable y fecha por confirmar. Partir con diez duplas nuevas en Santiago o la Región de Valparaíso. Registrar cuántas pasan la luz en 15 segundos sin ayuda, cuántas completan la ronda y qué se les hizo difícil. Ofrecer una sesión de réplica en Mendoza a las comunidades de creadores con las que ya hay contacto, sin presumir acuerdos.

**Privacidad del retorno.** Los 15 canjes y 5 retornos siguen pendientes. No se deben deducir de apodos, sellos, IP o dispositivos. Con consentimiento, usar un identificador de piloto separado de los datos de contacto y una entrega confirmada. Contar a cada titular una vez si inicia el segundo juego con saldo válido después del cierre en otra fecha local de Chile, en la ventana acordada. Publicar solo totales y explicar el método.

**Fuentes técnicas.** [Redes de Avalanche](https://build.avax.network/docs/primary-network), [semántica de eth_call](https://ethereum.org/en/developers/docs/apis/json-rpc/#eth_call) y [funciones independientes en Vercel](https://vercel.com/docs/functions/functions-api-reference).
