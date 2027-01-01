# Welcome Trip 1.5 · Alpha Arcade

Una feria en la costa chilena. Dos personas se pasan una chispa, encienden el faro y se llevan a Brisa a otro juego. Hay modos en el mismo equipo, con invitación por enlace y de práctica. Se puede jugar sin billetera.

![Portada con dos personajes y un faro](docs/portada.png)

## Probar la versión 1.5

[Demo en español](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html) · [English demo](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html?lang=en) · [Ensayo con dos celulares](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/?prueba=qr) · [Panel del piloto](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/piloto.html)

1. En la demo selecciona **Verificar ronda de ejemplo**. El servidor recalcula 45 segundos de botones simulados. La prueba es independiente del canje.
2. Abre **Probar a Brisa en Fuji** y compara dos pases ficticios. El nodo de Avalanche ejecuta el contrato de la edición piloto en una consulta de lectura y descarta el estado. Nadie recibe un activo con esta prueba.
3. Vuela con el pase A. Arrastra el personaje para tomar una conchita y atravesar el aro dorado. Enciende tres faros antes de que se acaben los 30 segundos. Con el pase B juega con Rotor. Los puntos siguen las mismas reglas.
4. En **Medir el piloto** carga el cierre de ejemplo. La herramienta distingue ensayos, duplas que se conocieron, intentos sin ayuda, recibos de canje y declaraciones de regreso entre los días 1 y 7.

**Estado al 1 de enero de 2027.** El canje recuperable por correo requiere una aplicación activa en Privy y la firma del administrador para publicar el contrato en Fuji. El regreso tras el cierre se comprobó con credenciales y cadena de ensayo. Los 50 pases con una partida completa, 15 canjes y 5 regresos son objetivos para el piloto. Aún falta medirlos en terreno.

La rama `feature/piloto-avalanche-1.5` parte de `feature/privy-1.4`. Revisa las [cinco evaluaciones internas](docs/EVALUACIONES-1.5.md), la [guía técnica en inglés](docs/REVIEW-1.5.md), la [pauta de terreno](docs/PILOTO-1.5.md) y las [pruebas de la versión](evidence/1.5/).

## Historial de la versión 1.4

[Abrir la estación con QR](https://welcome-trip-brisa-7p1fyx.vercel.app/?prueba=qr) · [Jugar sin cuenta](https://welcome-trip-brisa-7p1fyx.vercel.app/arcade.html) · [Volver con Brisa](https://welcome-trip-brisa-7p1fyx.vercel.app/brisa.html) · [Entregas del organizador](https://welcome-trip-brisa-7p1fyx.vercel.app/entregas.html)

**Estado del laboratorio al 1 de enero de 2027.** Se puede jugar como invitado, formar una dupla y reclamar a Brisa en el celular. La recuperación por correo y el canje público requieren activar la aplicación de Privy y publicar el contrato en Fuji. En el ensayo con dos equipos se usaron credenciales de prueba y un contrato ejecutado en memoria. No hubo correos ni transacciones públicas.

La rama `feature/privy-1.4` integra el contrato de `feature/brisa-fuji-1.4` y la estación de `feature/piloto-1.3`. La cuenta del visitante y la billetera de la organización tienen funciones distintas. La organización revisa y firma cada entrega. Una vez confirmada, el segundo juego puede consultar el saldo aunque la sala haya cerrado. El avatar, el récord y otros objetos se mantienen en el equipo original.

Consulta [la guía de activación](docs/RECUPERACION.md), [las pruebas y los límites de la 1.4](docs/VERSION-1.4.md) y [el contrato de Brisa](docs/BRISA-FUJI.md).

## Cómo partir

Estos enlaces conservan la edición 1.3 para comparar la experiencia sin cuenta.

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

A partir de una copia de esta rama, `node scripts/verify-evidence.mjs` vuelve a compilar el contrato y recalcula la ronda sin conectarse a una red. Requiere instalar antes las dependencias. También revisa que los datos de prueba estén separados de las métricas de público.

El pasaporte del juego usa un ERC-1155 en memoria. Al terminar una dupla con botones en el mismo equipo, se puede pedir al servidor que repita el cálculo sin recibir puntaje, perfil ni código de sala. La verificación es opcional.

En [la prueba de Fuji](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/fuji.html), el nodo público de Avalanche ejecuta un ensayo desechable mediante `eth_call`. El código exacto de BrisaFuji emite una unidad a una cuenta ficticia y el segundo contrato lee dos saldos. Puedes comparar ambas respuestas en el juego y descargar el resultado. Cada ejecución descarta el estado. Esta prueba es independiente del piloto de acceso por correo y emisión en Fuji.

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
