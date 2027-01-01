# Distribución

La copia para ejecución directa es el archivo portátil creado por `pnpm offline` tras compilar. El directorio `public` contiene los archivos para un alojamiento estático. No se deben subir fuentes privadas, perfiles de herramientas, registros ni resultados de pruebas a ese directorio.

## Versiones

Para retomar la versión actual usa `git clone -b feature/piloto-avalanche-1.5 Welcome-Trip-1.5.bundle bienvenida`. La carpeta de evidencia se encuentra en [evidence/1.5](../evidence/1.5/). Abre [la demo 1.5](https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app/demo.html) para revisar el producto sin crear una sala.

Para recuperar la 1.4 desde el respaldo usa `git clone -b feature/privy-1.4 Welcome-Trip-1.4.bundle bienvenida`. La rama integrada incluye la etapa de contrato de `feature/brisa-fuji-1.4`. Consulta [los resultados](VERSION-1.4.md) y [los pasos de activación](RECUPERACION.md).

### Publicar la Preview 1.5

1. En Node 24 con pnpm 11, instala con `pnpm install --frozen-lockfile --ignore-scripts`. Corre `pnpm qa` para compilar y verificar antes de preparar una distribución. Durante el desarrollo `pnpm build:game` recompila el juego y los contratos. `pnpm build:privy` fuerza una nueva compilación del módulo de correo. El comando completo `pnpm build` revisa las huellas de los insumos y los archivos de salida para reutilizar ese módulo si se mantiene intacto.
2. Ejecuta `pnpm stage:lab`. La ubicación nueva se guarda en `artifacts/preview15-path.txt`. Revisa `artifacts/preview15-manifest.json`. Esa carpeta contiene recursos públicos, funciones empaquetadas de validación de cuenta y de partidas, configuración web y un manifiesto mínimo de Node. No subas todo `artifacts`.
3. Vincula solo la carpeta preparada a `arcade-welcome-trip-lab` y despliega en Preview. Comprueba `/api/brisa`, el dominio permitido en Privy y los dos flujos. Para operar, usa el mismo origen en la estación y en los celulares durante la jornada. Evita cambiar el contrato de una edición ya publicada.
4. La versión portátil conserva la experiencia local. El correo requiere HTTPS, el servidor y Privy. El canje requiere una sala con conexión y la billetera del responsable en Fuji.

La 1.5 agrega las entradas `demo.html` y `piloto.html`. Nunca incluyas comprobantes privados o exportaciones de público en el material de distribución. La evidencia pública incluye exclusivamente datos de ensayo y verificaciones de solo lectura.

### Versiones anteriores

La etapa 1.3 se conserva en `feature/piloto-1.3`. Para recuperar el respaldo local ejecuta `git clone -b feature/piloto-1.3 Welcome-Trip-1.3.bundle bienvenida`. Después de instalar las dependencias, `pnpm build` prepara los recursos. La publicación del laboratorio incluye `public/`, `vercel.json`, `api/replay.mjs`, `src/duo/game.js`, `src/duo/replay.js` y un paquete privado con `type` configurado como `module`. La aplicación estática funciona sin la función, pero no podrá comparar resultados en servidor. La versión portátil omite ese control, los enlaces en línea y la prueba en Fuji.

El prototipo de ideathon está en `legacy/ideathon-v1`. El prototipo local de la plaza se conserva en `legacy/plaza-local`. La versión anterior conectada a Firebase queda en `next/welcome-trip-v2`. La línea de publicación de esta etapa empieza en `release/welcome-trip-1.0`. El número comercial se reinició al establecer la nueva base jugable.

Para abrir el respaldo de Git ejecuta `git clone -b release/welcome-trip-1.2 Welcome-Trip-1.2.bundle bienvenida`. La etiqueta `welcome-trip-v1.2.0` fija esta entrega. La versión 1.0 conserva su propia rama y etiqueta. Los archivos generados `public/js/arcade.js` y `public/evm.js` se reconstruyen desde fuentes y paquetes fijados.

## Publicación web de la 1.3

1. Compilar con `pnpm build` y validar con `pnpm qa`.
2. Comprobar que estén los cinco archivos generados en `public` (`evm.js`, `js/arcade.js`, `js/fuji.js`, `js/ensayo.json` y `js/contratos.txt`) y las carpetas `fonts` y `vision`. Las tipografías Londrina Solid y Space Mono se distribuyen con [OFL](../public/fonts/OFL.txt). El detector reutiliza recursos de Alpha Arcade con [avisos de licencia](../public/vision/LICENSE.txt). El generador de QR mantiene su aviso en [qr.js](../public/qr.js).
3. Servir la carpeta `public` con las cabeceras de [vercel.json](../vercel.json). El trabajador de EVM necesita WebAssembly. Su política bloquea conexiones externas. No agregar permisos de scripts remotos al trabajador.
4. Para una instancia independiente, cambiar la configuración web pública del proyecto Firebase en `public/config.js`, habilitar acceso anónimo y validar reglas. Una copia del repositorio apunta al entorno de ensayo hasta hacer ese cambio. No conectar con datos reales sin revisar controles de acceso.
5. Comprobar en una ventana independiente que la invitación, el canje, el segundo juego y el QR funcionen. El origen debe ser el mismo entre la primera y la segunda experiencia para recuperar el pase local.

La cámara requiere un contexto seguro compatible. En caso de falla, se puede continuar con los botones. La edición portátil incluye sus dependencias y permite jugar sin depender de Firebase.
