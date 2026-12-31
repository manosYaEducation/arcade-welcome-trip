# Welcome Trip · Plaza de El Tabo

Preview independiente para probar la acreditación, los juegos y el pasaporte. El proyecto de Vercel se llama arcade-welcome-trip-lab. El Firebase aislado es arcade-welcome-trip-v2 (Spark, Realtime Database en us-central1). El directorio web es public. La aplicación publicada es estática. En un clon nuevo hay que compilar antes de servir los archivos. Requiere internet para cargar el SDK público de Firebase y permitir el intercambio entre dispositivos.

## Prueba de campo

1. Abrir la URL del proyecto una sola vez en el computador. Esperar a que diga Sala abierta. Usar el botón de pantalla completa si hace falta.
2. Desactivar el Wi-Fi del teléfono para verificar la conexión móvil. Escanear el QR lateral con la cámara del sistema. Elegir un apodo, cuerpo, mascota y color. Pulsar Enviar a la pantalla.
3. Esperar a que aparezca el personaje. En el computador, pulsar Jugar. Con varias personas, el botón del protagonista permite elegir un turno. En Cazaluces se arrastra el dedo o el mouse, o se usan las flechas. Se puede activar la cámara de movimiento o usar un mando compatible. Una ronda dura 40 s. Tras 20 s sin movimiento se cancela el turno. Con 20 luces se equipa un pin.
4. Revisar el récord en el celular. En la estación, Ver código agranda la ficha del puesto. En el celular, ingresar el código del puesto o escanear el QR. Pulsar Coleccionar. Repetir el mismo puesto no suma otro sello.
5. Salir de la plaza desde el teléfono. Verificar que baja el número de activos y que se conserva el de pases. Volver desde el mismo navegador. El total de pases debe mantenerse. Un móvil inactivo libera la conexión tras 3 min, o al volver de una pausa prolongada. Con el navegador en segundo plano el sistema puede suspender los temporizadores.
6. En Estación → Editar puestos, adjuntar material de exhibición autorizado. Las fichas de ejemplo son ficticias. Solo viajan los textos, los videos se reproducen localmente y se eligen de nuevo al recargar. El modo destacado aparece durante 11 s tras 35 s sin interacción.
7. Finalizar desde Estación → Cerrar sala y borrar sus datos. El cierre manual borra los datos de esa sala y abre una nueva. No recargar durante la feria. Al recargar cambia el QR. Las reglas limitan el acceso de cada sala a 12 h y la estación intenta limpiar después. El borrado automático depende del navegador de la estación y no es una garantía. Las identidades anónimas de Auth se gestionan por separado.

## Interpretación de los números

Pases distintos por sala, no personas verificadas. El apodo es público. Los invitados locales también suman y se distinguen de los anfitriones y simulaciones. Los activos se ordenan por mejor puntaje de una partida más 10 por cada puesto distinto. La pantalla muestra hasta 18 figuras y hasta tres líderes. El récord local y el álbum se guardan en el dispositivo. El código del puesto no prueba presencia física. No entregar premios de valor ni descuentos reales a partir de esta demo.

La estación y los dispositivos activos consumen conexiones simultáneas. La dupla usa una sesión independiente por participante. Para un piloto, revisar los límites vigentes del proyecto, medir el máximo de ocupación y contar con respaldo local. La cámara queda en el dispositivo. Antes de un despliegue comercial faltan administración autenticada, prevención de abuso, limpieza programada, validación de premios y pruebas de concurrencia.

Las reglas Firebase viven fuera de public. Los parámetros de Firebase Web son identificadores del cliente. No distribuir archivos .env, registros de CLI, configuraciones .vercel ni credenciales. La librería local de QR conserva su licencia MIT en qr.js.
