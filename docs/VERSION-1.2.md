# Welcome Trip 1.2

La plaza registra pases, muestra avatares y permite armar una ruta. Dos sellos de puestos distintos habilitan la Estela de mar en Vuelo de Brisa. La estela tiene un efecto visual y no altera el puntaje. En el arcade independiente, **Mi pasaporte → Probar ruta de dos puestos** permite ensayarla sin escribir visitas en Firebase.

[Arcade jugable](https://arcade-welcome-trip-4tsgb1w6d-alphadocere-gmailcoms-projects.vercel.app/arcade.html) · [Estación con QR para celular](https://arcade-welcome-trip-4tsgb1w6d-alphadocere-gmailcoms-projects.vercel.app/?prueba=qr) · [Panel de pruebas sin conexión a Firebase](https://arcade-welcome-trip-4tsgb1w6d-alphadocere-gmailcoms-projects.vercel.app/?prueba=1#pruebas)

## Prueba en terreno

1. En el computador abre la estación con QR. Escanea desde un celular con datos móviles. Podrás entrar sin compartir wifi. Usa un apodo ficticio y elige el personaje.
2. Ensaya los códigos `CER242` y `MIE345` en el pasaporte. Repetir uno no sumará un segundo puesto. En el panel revisa la proporción de pases que alcanzó la ruta. Un sello prueba que se ingresó el código. No acredita una venta ni presencia física.
3. Elige **Jugar en pareja**. La estación da prioridad a pases móviles activos frente a anfitriones. Prueba salir del teléfono y volver. Confirma que el mismo pase reaparezca. Los dos jugadores locales usan una mitad cada uno, o W y flecha arriba. En línea, cada equipo elige su control y si quiere usar la cámara.
4. Alternen una mano arriba y otra abajo para desplazar la luz. Cuando llegue al centro, suban ambas. Dos encendidos en una partida permiten el canje. Una ronda completa dura 45 s. También sirven 10 luces en Cazaluces. La práctica con guía sirve solo para una entrega local de demostración y queda fuera del ranking.
5. En el mismo dispositivo abre el pasaporte, reclama a Brisa y pulsa **Simular cierre de feria**. Esta opción borra el origen del logro en el pase, sin borrar una sala de Firebase. El cierre real de la estación se hace desde Administración tras exportar el resumen.
6. En Vuelo de Brisa verifica el saldo uno y la estela. Cambia a un pase que no haya reclamado para probar el dron Rotor. Para otro dispositivo elige **Volar en otro equipo**. Comparen el código y autoricen una ronda. El permiso no modifica el inventario ni los récords del invitado.
7. Al terminar, guarda el CSV agregado, retira saludos de prueba, cierra la sala en Administración y apaga la cámara. No recargues el computador antes de descargar el resumen.

## Ruta de puestos

```mermaid
sequenceDiagram
  actor V as Visitante
  participant P as Pasaporte
  participant R as Firebase de ensayo
  participant A as Administración
  participant J as Vuelo de Brisa
  V->>P: Ingresa el código de un puesto
  P->>R: Solicita un sello por pase y puesto
  R-->>P: Actualiza identificadores del pase
  R-->>A: Actualiza el registro de la estación
  A->>A: Cuenta pases con uno y dos puestos únicos
  alt Al menos dos diferentes
    P->>P: Guarda la estela en el dispositivo
    P->>J: Inicia con apariencia y estela
    J-->>V: Rastro turquesa sin ventaja de puntaje
  else Solo un puesto
    P-->>V: Muestra avance y siguiente paso
  end
```

## Autorización temporal entre dos equipos

```mermaid
sequenceDiagram
  actor O as Persona con Brisa
  participant A as Dispositivo A
  participant E as Contrato EVM local
  participant R as Firebase /flights
  participant B as Dispositivo B
  O->>A: Volar en otro equipo
  A->>R: Crea enlace por 120 s y programa limpieza
  A-->>B: QR o enlace privado con fragmento
  B->>R: Solicita el único cupo y genera código
  R-->>A: Código de cuatro cifras
  alt Las cifras coinciden y la persona autoriza
    A->>E: balanceOf del pase y edición 1
    E-->>A: Saldo 1
    A->>R: Apariencia numérica, estela y resultado local
    R-->>B: Acceso de demostración
    B->>R: Confirma recepción
    R-->>A: Recibido
    A->>R: Retira la sala temporal
    B->>B: Juega una vez sin guardar el pase prestado
  else Rechazo, desconexión o vencimiento
    A->>R: Cierra la solicitud
    B-->>B: Resuelve a vuelo no disponible
  end
```

La interfaz del invitado consume el permiso durante una partida. La autenticación anónima y las reglas impiden ocupar dos veces el enlace. El emisor es un navegador de demostración que controla su estado local. El resultado no tiene valor económico. Una aplicación modificada puede falsear la simulación o repetir la apariencia guardada. El enlace no equivale a una prueba de titularidad.

## Arquitectura del piloto propuesto

```mermaid
sequenceDiagram
  actor J as Persona adulta
  participant P as Pasaporte
  participant V as Privy
  participant S as Emisor del servidor
  participant F as Avalanche Fuji
  participant G as Segundo juego
  J->>P: Acepta guardar una edición de prueba
  P->>V: Inicio opcional por correo
  V-->>S: Sesión y cuenta a verificar
  S->>S: Valida ronda, identidad y canje único
  S->>F: Entrega edición 1 a la cuenta verificada
  F-->>S: Comprobante público
  Note over P,G: Estación apagada y datos de la sala eliminados
  J->>G: Regresa otro día desde un equipo nuevo
  G->>V: Recupera la sesión y verifica la cuenta
  G->>F: Lee balanceOf en el contrato permitido
  alt Edición 1 y saldo unitario
    G-->>J: Brisa
  else Sin saldo, sin red o sin sesión
    G-->>J: Rotor y opción de reintentar
  end
```

Esta última secuencia es trabajo futuro. No hay contrato publicado ni transacciones de jugadores en Fuji. El [lector](LECTOR.md) ya se ejercitó con la interfaz y el bytecode de la prueba local.

## Alcance y límites

- El resumen incluye inscritos por pase, activos, partidas de Cazaluces de visitantes, sellos y porcentaje con dos puestos sobre el total. Las partidas de dupla se cuentan aparte al completar la ronda con dos visitantes locales de la estación. La práctica, los anfitriones y las invitaciones remotas no suman esa métrica. Guardar por separado el corte antes de reiniciar o cambiar de día.
- El pase móvil se guarda en el navegador. El modo de ensayo con QR utiliza almacenamiento de sesión aislado. Las personas pueden tener más de un pase si cambian de dispositivo. No hay identidad única entre ferias.
- Un puesto puede mostrar información, un beneficio o un objeto. Verificar el canje comercial con el locatario requiere un sistema adicional. La realidad aumentada basada en fotos de locales y la persistencia automática por varios días siguen pendientes.
- Probar luces, distancia a cámara, conectividad y reconexión física antes de invitar público. La batería automatizada no reproduce la red ni la iluminación del recinto.
