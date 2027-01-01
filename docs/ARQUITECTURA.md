# Arquitectura de Welcome Trip

## Pruebas de contrato y retorno de la versión 1.5

La [demo](REVIEW-1.5.md) ofrece dos experimentos separados. El servidor recalcula botones de una ronda sintética con `POST /api/replay`. El navegador usa un contrato temporal dentro de `eth_call` contra el nodo público de Fuji. La aprobación del organizador y el canje de una edición persistente siguen otro recorrido. No existe una solicitud automática de emisión desde la portada.

```mermaid
sequenceDiagram
    actor V as Visitante
    participant N as Navegador de juego
    participant F as Nodo Fuji
    participant A as Administrador
    participant P as Panel local
    V->>N: Probar dos pases ficticios
    N->>F: eth_chainId y último bloque
    N->>F: eth_call con EnsayoPiloto en el bloque elegido
    F-->>N: Huellas, saldos y controles negativos
    Note over N,F: Se descartan las escrituras. No se crea ningún derecho.
    N-->>V: Brisa en A y Rotor en B
    opt Piloto real tras configurar cuenta y contrato
        Note over V,A: Canje en sala abierta según RECUPERACION.md
        A->>F: Entrega de la edición con permiso del participante
        F-->>A: Recibo y evento Entregada
        opt Consentimiento para la medición
            A->>P: Archivo privado de canje
        end
        A->>P: Cierre local de la jornada
        V->>N: Volver con la misma cuenta y sala cerrada
        N->>F: Comprobar red, código, emisor, dominio y saldo
        F-->>N: Saldo y bloque
        V->>N: Jugar el vuelo de 30 segundos
        opt Participación voluntaria
            N->>F: Volver a leer saldo y bloque
            V->>N: Firmar VueloTerminado fuera de la cadena
            N-->>V: Descargar archivo privado
            V->>A: Compartir archivo si lo desea
            A->>P: Seleccionar todos los archivos autorizados
            P->>F: Consultar recibos, contrato y cabeceras de bloques
            P->>P: Verificar firmas, deduplicar y calcular fechas en Santiago
            P-->>A: Totales para revisión interna
        end
    end
```

El diagrama describe la lógica. Los comprobantes se manejan como archivos privados, sin un servicio de carga o envío automático. La ventana D1 a D7 usa fechas de calendario de Santiago y exige un inicio posterior al cierre. Una declaración firmada puede referirse a bloques del pasado. Por eso la pauta de terreno separa declaraciones de vuelos corroborados.

- [Prueba de solo lectura](../src/sdk/pilot-proof.js) y [contrato de ensayo](../contracts/EnsayoPiloto.sol).
- [Formato de comprobantes](../src/pilot/cards.js), [validación del cierre](../src/pilot/closure.js) y [resumen](../src/pilot/study.js).
- [Vista de operación](../public/piloto.html) y [protocolo de la jornada](PILOTO-1.5.md).

## Base de las versiones anteriores

La [secuencia de la versión 1.4](RECUPERACION.md) separa tres comprobaciones. El servidor reconoce la cuenta de Privy, la estación verifica el pase de la feria y [el contrato de Brisa](BRISA-FUJI.md) registra el derecho de la billetera con autorización del emisor. Al volver, el segundo juego comprueba la sesión y el saldo sin abrir la sala. Ni el jugador invitado ni el proyector necesitan descargar el SDK de correo.

La base jugable conserva estos cuatro flujos. El [anexo de la versión 1.2](VERSION-1.2.md) cubre la ruta de puestos y la autorización temporal entre equipos. La [versión 1.3](VERSION-1.3.md) agrega los diagramas de la dupla móvil, la reconstrucción de una ronda y el ensayo en Fuji.

El acceso directo es [arcade.html](../public/arcade.html). La estación y el pasaporte de feria montan el mismo juego en una ventana interna. La edición portátil incluye el juego y los recursos de cámara en un archivo HTML. La invitación requiere la versión web.

## Componentes y responsabilidades

El código de la experiencia vive en `src`. La estación, el teléfono y sus adaptadores se mantienen en `public`. El compilador genera `js/arcade.js`, `evm.js`, `js/fuji.js`, `js/ensayo.json` y `js/contratos.txt`. La EVM local se carga al reclamar, mostrar un pase desbloqueado, consultar expresamente el contrato o leer una edición ya entregada. La pantalla de Fuji usa su propia entrada. La función `api/replay.mjs` comparte el motor de botones con el juego.

```mermaid
classDiagram
    class Plaza {
      +candidates()
      +recordRound(persona, puntos)
      +publicBoard()
    }
    class Arcade {
      +open(options)
      +home(game)
      +start(input)
      +complete(result,seats)
      +passport()
    }
    class Camera {
      +open()
      +sample(ms)
      +stop()
    }
    class Hands {
      +sample(hands,time)
      +visible(time)
      +reset()
    }
    class Duo {
      +stepDuo(state,inputs,seconds)
      +targets(state)
      +coach(state,side)
    }
    class Room {
      +open()
      +input(up,seen,ready)
      +publish(phase,state)
      +close()
    }
    class OnlineRound {
      +frame(state,dt,up,seen,emit)
    }
    class Pass {
      +source
      +issued
      +closed
      +best
      +award(game,result)
      +closeFair()
    }
    class LedgerClient {
      +read(passes,id)
      +claim(passes,id)
      +stop()
    }
    class BrisaPrueba {
      +entregar(jugador)
      +balanceOf(jugador,id)
    }
    class Flight {
      +stepFlight(state,input,seconds)
    }
    Plaza --> Arcade : abre con dos personajes
    Arcade --> Camera : si recibe permiso
    Camera *-- Hands
    Arcade --> Duo
    Arcade --> OnlineRound
    OnlineRound --> Room
    OnlineRound --> Duo
    Arcade --> Pass : conserva las marcas
    Arcade --> LedgerClient
    LedgerClient ..> BrisaPrueba : trabajador local
    Arcade --> Flight : compañero según saldo
```

Diagrama conceptual. `Duo`, `Flight` y `Pass` representan módulos con funciones puras y estado explícito. Los objetos `Camera`, `Hands`, `LedgerClient`, `OnlineRound` y `Room` sí son clases en el código.

## Secuencia de una invitación

La persona que crea la sala elige su avatar. La otra persona recibe un enlace con el código en el fragmento. Abrirlo muestra la invitación. Al tocar **Entrar a la sala** se ocupa el único cupo libre. En cada navegador la cámara es opcional. Si se elige cámara, basta una mano para el modo en línea.

```mermaid
sequenceDiagram
    autonumber
    actor A as J1
    participant H as Navegador anfitrión
    participant R as Firebase de ensayo
    participant G as Navegador invitado
    actor B as J2
    A->>H: Invitar por enlace
    H->>R: Sesión en memoria y meta de la sala
    H-->>A: Enlace temporal o QR
    A-->>B: Comparte el enlace en privado
    B->>G: Elige personaje y confirma la entrada
    G->>R: Solicita el asiento B una sola vez
    alt Cupo disponible y menos de cinco minutos
      R-->>H: Apariencia de J2 y estado de preparación
      R-->>G: Apariencia de J1 y estado de preparación
      A->>H: Listo con botón o cámara
      B->>G: Listo con botón o cámara
      H->>R: Inicio con hora del servidor
      R-->>G: Cuenta regresiva
      loop Hasta 45 segundos de juego activo
        G->>R: Cambio de control y presencia
        R-->>H: Control de J2
        H->>H: Calcula física, entregas y encendidos
        H->>R: Control de J1 y estado confirmado
        R-->>G: Ajuste de la predicción local
      end
      H->>R: Resultado de la ronda
      R-->>G: Mismo resultado
      H->>H: Actualiza el pase local de J1
      G->>G: Actualiza el pase local de J2
    else Enlace vencido u ocupado
      R-->>G: Acceso rechazado
    end
```

La invitación replica el patrón de dos jugadores de Alpha Arcade. En Welcome Trip el intercambio pasa por Realtime Database. Con esto se puede usar una red móvil en un extremo y otra conexión en el otro. La imagen y el micrófono quedan fuera del transporte. Se sincronizan cambios de control, señales de presencia y correcciones de estado. No se transmite cada cuadro del juego.

J1 calcula el resultado. J2 simula los cuadros entre actualizaciones para suavizar el movimiento. Si se pierde la señal de una mano se pausa el avance. Si J2 sale y no vuelve durante la espera, J1 puede terminar con la guía en una ronda de práctica. Si sale J1, la sala termina. Una revancha requiere que ambos vuelvan a estar listos. El enlace caduca para nuevos ingresos a los cinco minutos. Los permisos de partida duran hasta quince minutos y hay un máximo de veinte rondas por sesión.

## Estados de Pásame la luz

```mermaid
stateDiagram-v2
    [*] --> Portada
    Portada --> Sala : Invitar o aceptar
    Portada --> Preparacion : Mismo equipo o práctica
    Sala --> Preparacion : Dos personas
    Sala --> Portada : Salida o vencimiento
    Preparacion --> Preparacion : Calibrar o elegir botones
    Preparacion --> Jugando : Controles listos
    state Jugando {
      [*] --> Ida
      Ida --> Vuelta : Primera recepción
      Vuelta --> Subir : Segunda recepción
      Subir --> Lanzar : Ambos extremos arriba
      Lanzar --> Ida : Encendido y cambio de lado
    }
    Jugando --> Pausa : Falta señal
    Pausa --> Jugando : Vuelve señal o entra guía
    Pausa --> Portada : Sin actividad
    Jugando --> Resultado : Termina el reloj
    Jugando --> Portada : Salida sin premio
    Resultado --> Preparacion : Revancha
    Resultado --> Pasaporte : Ver mi pase
    Pasaporte --> Portada : Seguir jugando
```

La reanudación desde una pausa conserva alturas, velocidad de la chispa, carga y puntaje. El primer ciclo parte a la izquierda. Tras el encendido el siguiente comienza en el muelle contrario. Cada pase suma diez puntos más una bonificación de racha de hasta diez puntos. Un encendido suma cuarenta. La meta de dos encendidos habilita el canje al terminar la ronda. La práctica puede habilitar la demostración y se contabiliza aparte.

## Entrega y segundo juego

```mermaid
sequenceDiagram
    actor J as Persona
    participant P as Pase local
    participant W as EVM en trabajador
    participant C as BrisaPrueba ERC1155
    participant V as Vuelo de Brisa
    J->>P: Completa el objetivo y elige reclamar
    P->>W: claim con A o B
    W->>C: entregar a la cuenta ficticia
    alt Emisor autorizado y saldo cero
      C-->>W: TransferSingle por una unidad
      W->>C: balanceOf de la edición 1
      C-->>W: Saldo uno
      W-->>P: Entrega confirmada
      P->>P: Guarda el canje local
    else Pase repetido
      C-->>W: YaEntregada
    end
    J->>P: Simular cierre de feria
    P->>P: Retira la fuente de elegibilidad
    J->>V: Iniciar con el pase seleccionado
    V->>W: read del pase y la edición
    W->>C: balanceOf
    C-->>V: Saldo a través del trabajador
    alt Una unidad para este pase
      V-->>J: Brisa
    else Cero o lectura fallida
      V-->>J: Rotor
    end
```

**Límite de la demostración.** El contrato Solidity se compila y se ejecuta de verdad en memoria. Los dos identificadores son ficticios y se reutilizan en distintos navegadores. El cierre simulado solo elimina la marca de elegibilidad de la demo. La sala real de Firebase se administra por separado. Al recargar se reconstruyen las entregas desde el almacenamiento del navegador. Quien controle ese navegador puede alterar su propia simulación. Este flujo no demuestra propiedad externa, identidad, escasez global ni ejecución en Fuji.

## Dónde revisar cada parte

| Tema | Implementación |
| --- | --- |
| Plaza, celular y proyector | [Adaptador](../public/launcher.js), [plaza](../public/plaza.js), [proyector](../public/projector.js) |
| Detector local | [Cámara](../src/duo/camera.js), [lectura por lado](../src/duo/hands.js) |
| Mecánica y controles | [Física](../src/duo/game.js), [entrada y salida](../src/app/play.js) |
| Invitación, datos y reloj | [Sala](../src/online/room.js), [formato](../src/online/protocol.js), [sincronización](../src/online/sync.js) |
| Pasaporte y mascota | [Pase](../src/app/pass.js), [trabajador](../src/brisa/worker.js), [contrato](../contracts/BrisaPrueba.sol) |
| Otro juego propio | [Vuelo](../src/flight/game.js), [escenas](../src/art/scenes.js) |
| Permisos y pruebas | [Reglas](../database.rules.json), [seguridad](../SECURITY.md), [ensayos](PRUEBAS.md) |
