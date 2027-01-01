# Distribución

La copia para ejecución directa es el archivo portátil creado por `pnpm offline` tras compilar. El directorio `public` contiene los archivos para un alojamiento estático. No se deben subir fuentes privadas, perfiles de herramientas, registros ni resultados de pruebas a ese directorio.

## Versiones

La etapa 1.3 se conserva en `feature/piloto-1.3`. Para recuperar el respaldo local ejecuta `git clone -b feature/piloto-1.3 Welcome-Trip-1.3.bundle bienvenida`. Después de instalar las dependencias, `pnpm build` prepara los recursos. La publicación del laboratorio incluye `public/`, `vercel.json`, `api/replay.mjs`, `src/duo/game.js`, `src/duo/replay.js` y un paquete privado con `type` configurado como `module`. La aplicación estática funciona sin la función, pero no podrá comparar resultados en servidor. La versión portátil omite ese control, los enlaces en línea y la prueba en Fuji.

El prototipo de ideathon está en `legacy/ideathon-v1`. El prototipo local de la plaza se conserva en `legacy/plaza-local`. La versión anterior conectada a Firebase queda en `next/welcome-trip-v2`. La línea de publicación de esta etapa empieza en `release/welcome-trip-1.0`. El número comercial se reinició al establecer la nueva base jugable.

Para abrir el respaldo de Git ejecuta `git clone -b release/welcome-trip-1.2 Welcome-Trip-1.2.bundle bienvenida`. La etiqueta `welcome-trip-v1.2.0` fija esta entrega. La versión 1.0 conserva su propia rama y etiqueta. Los archivos generados `public/js/arcade.js` y `public/evm.js` se reconstruyen desde fuentes y paquetes fijados.

## Publicación web

1. Compilar con `pnpm build` y validar con `pnpm qa`.
2. Comprobar que estén los cinco archivos generados en `public` (`evm.js`, `js/arcade.js`, `js/fuji.js`, `js/ensayo.json` y `js/contratos.txt`) y las carpetas `fonts` y `vision`. Las tipografías Londrina Solid y Space Mono se distribuyen con [OFL](../public/fonts/OFL.txt). El detector reutiliza recursos de Alpha Arcade con [avisos de licencia](../public/vision/LICENSE.txt). El generador de QR mantiene su aviso en [qr.js](../public/qr.js).
3. Servir la carpeta `public` con las cabeceras de [vercel.json](../vercel.json). El trabajador de EVM necesita WebAssembly. Su política bloquea conexiones externas. No agregar permisos de scripts remotos al trabajador.
4. Para una instancia independiente, cambiar la configuración web pública del proyecto Firebase en `public/config.js`, habilitar acceso anónimo y validar reglas. Una copia del repositorio apunta al entorno de ensayo hasta hacer ese cambio. No conectar con datos reales sin revisar controles de acceso.
5. Comprobar en una ventana independiente que la invitación, el canje, el segundo juego y el QR funcionen. El origen debe ser el mismo entre la primera y la segunda experiencia para recuperar el pase local.

La cámara requiere un contexto seguro compatible. En caso de falla, se puede continuar con los botones. La edición portátil incluye sus dependencias y permite jugar sin depender de Firebase.
