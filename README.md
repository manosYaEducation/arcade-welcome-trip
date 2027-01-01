# Welcome Trip 1.3 · Alpha Arcade

Una feria en la costa chilena. Dos personas se pasan una chispa, encienden el faro y se llevan a Brisa a otro juego. Hay modos en el mismo equipo, con invitación por enlace y de práctica. Se puede jugar sin billetera.

![Portada con dos personajes y un faro](docs/portada.png)

## Cómo partir

[Jugar en la Preview 1.3](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/arcade.html) · [Abrir una sala de ensayo con QR](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/?prueba=qr) · [Simular 500 pases sin conexión a Firebase](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/?prueba=1#pruebas)

[Prueba jugable en Fuji](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/fuji.html) · [English test on Fuji](https://arcade-welcome-trip-fv0hn060c-alphadocere-gmailcoms-projects.vercel.app/fuji.html?lang=en) · [Qué demuestra cada prueba](docs/VERSION-1.3.md)

Para jugar en la feria, abre la sala de ensayo en el computador. Escaneen el QR desde dos celulares distintos, envíen ambos personajes y elijan **Jugar en pareja** en la estación. Con dos encendidos en la misma ronda, cada celular podrá abrir **Brisa y mis juegos** y reclamar una mascota local.

Entra a **Mi pasaporte → Probar ruta de dos puestos**. Prueba los dos puestos para activar la Estela de mar. En **Pásame la luz** invita a otra persona o elige práctica. Después de dos encendidos, reclama a Brisa y elige **Volar en otro equipo**. El enlace vence a los dos minutos. Confirma los cuatro dígitos y juega una vez en el otro equipo.

Usa Node.js 24 y pnpm 11. En la raíz del repositorio ejecuta los siguientes comandos.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm build
pnpm start
```

Abre [el arcade](http://127.0.0.1:4173/arcade.html) para jugar o [la plaza de ensayo](http://127.0.0.1:4173/?prueba=1) para verificar la operación de la feria sin Firebase. Para invitar a otra persona desde otra red se necesita una publicación HTTPS. El servidor local solo escucha al equipo donde se ejecuta.

Con **pnpm offline** se genera el HTML portátil en la carpeta de artefactos. Con **pnpm qa** se ejecuta la batería local. Las invitaciones y el QR en línea se comprueban aparte.

## Qué demuestra

El pasaporte del juego usa un ERC-1155 en memoria. Al terminar una dupla con botones en el mismo equipo, se puede pedir al servidor que repita el cálculo sin recibir puntaje, perfil ni código de sala. La verificación es opcional.

En una página independiente, el nodo público de Avalanche Fuji ejecuta un ensayo desechable mediante `eth_call`. Un contrato emite una unidad a una cuenta ficticia y el segundo contrato lee dos saldos. Puedes comparar ambas respuestas en el juego y descargar el resultado. Cada ejecución descarta el estado. No hay contrato desplegado, canje permanente, integración de Privy ni transacciones firmadas. Los resultados son de laboratorio.

## Documentación

- [Pruebas de 1.3, diagrama de secuencia y próximos hitos](docs/VERSION-1.3.md)
- [Administración, cierres y verificación local del JSON](docs/BITACORA.md)

- [Entrega 1.2, ruta de feria, autorización temporal y UML](docs/VERSION-1.2.md)
- [Evaluación, comparación y piloto](docs/EVALUACION.md)
- [Modelo de negocio y costos de operación](docs/NEGOCIO.md) y [calculadora de feria](docs/calculadora.html)
- [Lector de Brisa para otro juego de Alpha Arcade, español e inglés](docs/LECTOR.md)

- [Guía para presentar la experiencia](docs/OPERACION.md)
- [Arquitectura y cuatro diagramas UML](docs/ARQUITECTURA.md)
- [Estación y acreditación](docs/PLAZA.md)
- [Reglas internas de seguridad y privacidad](SECURITY.md)
- [Pruebas reproducibles](docs/PRUEBAS.md) y [resultados](evidence/)
- [Distribución, versiones y licencias](docs/DISTRIBUCION.md)
