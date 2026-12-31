# Welcome Trip 1.2 · Alpha Arcade

Una feria en la costa chilena. Dos personas se pasan una chispa, encienden el faro y se llevan a Brisa a otro juego. Hay modos en el mismo equipo, con invitación por enlace y de práctica. Se puede jugar sin billetera.

![Portada con dos personajes y un faro](docs/portada.png)

## Cómo partir

[Jugar en la Preview 1.2](https://arcade-welcome-trip-4tsgb1w6d-alphadocere-gmailcoms-projects.vercel.app/arcade.html) · [Probar el ingreso desde un celular](https://arcade-welcome-trip-4tsgb1w6d-alphadocere-gmailcoms-projects.vercel.app/?prueba=qr) · [Simular la feria](https://arcade-welcome-trip-4tsgb1w6d-alphadocere-gmailcoms-projects.vercel.app/?prueba=1#pruebas)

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

El contrato ERC-1155 se ejecuta en memoria. El pase permite ver el reconocimiento de una mascota en otro juego propio. La edición local no realiza transacciones ni usa Privy, Fuji o una billetera real. Los resultados son de laboratorio.

## Documentación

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
