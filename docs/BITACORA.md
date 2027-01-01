# Bitácora de la estación

Abre la [estación](https://welcome-trip-brisa-7p1fyx.vercel.app/) en el computador para una jornada. Para pruebas, usa la [sala de ensayo](https://welcome-trip-brisa-7p1fyx.vercel.app/?prueba=qr) y apodos ficticios. Usa un solo operador y una pestaña de estación por perfil de navegador. Para el público, abre el proyector desde el panel.

Si activaste el [piloto de Brisa](RECUPERACION.md), revisa las solicitudes pendientes antes del cierre y espera la confirmación en Fuji. Una solicitud pendiente desaparece de la sala al cerrar. El informe agregado no permite recuperarla. Una entrega ya confirmada se consulta [en el segundo juego](https://welcome-trip-brisa-7p1fyx.vercel.app/brisa.html) con la misma cuenta, incluso cuando ya no existe la sala. Muestra en la pantalla pública únicamente la vista del proyector.

1. En **Administrar → Resumen** revisa los ingresos y las últimas franjas de actividad. Elige la jornada actual o uno de los diez cierres guardados.
2. En **Visitantes** revisa los pases activos e inactivos. Los apodos pertenecen a la sala y quedan fuera del JSON.
3. Pulsa **Historial JSON** para guardar el informe seleccionado. El CSV corresponde a la sala actual. Descarga ambos antes de cambiar de equipo.
4. Si recargas la estación o vuelves a abrir el mismo enlace desde el mismo perfil de navegador, Firebase comprueba la propiedad de la sala. La estación recupera el QR original, los pases móviles, los sellos y los puntajes sincronizados. Espera a que termine la recuperación antes de jugar. El plazo de 12 horas se cuenta desde la apertura original.
5. **Cerrar sala** elimina la sala temporal de Firebase, invalida su QR y archiva los totales en el navegador. La nueva jornada comienza con cero luces. Borrar datos del sitio elimina los archivos locales del navegador. Mantén una copia del JSON descargado.

## Qué mide el informe

Los ingresos son pases móviles registrados, no vistas anónimas de página ni personas únicas verificadas. Los pases de Cazaluces cuentan una vez y las partidas cuentan cada resultado. Las duplas cuentan rondas completas de dos visitantes en la estación. El informe no sigue partidas particulares fuera de la estación. Los sellos y rutas reflejan puestos distintos. Cada fila de minutos contiene incrementos observados por la estación. Cuando la estación se reconecta, los cambios pendientes se atribuyen al minuto de recuperación. Las horas del archivo están en UTC.

El ensayo local con `?prueba=1` utiliza pases ficticios y memoria volátil. El ensayo conectado con `?prueba=qr` conserva el puntero y su bitácora solo en la pestaña actual. La dirección normal utiliza almacenamiento local persistente. Usar otra URL de Vercel, equipo, perfil o incógnito puede crear otra sala. La ronda en curso, visitantes creados a mano y el orden exacto de la fila no se reconstruyen.

## Seguridad y verificación

El PIN es una barrera local que se pierde al recargar. La autorización de administración en la base de datos depende de la sesión Firebase propietaria. El JSON no contiene nombres, identificadores de usuario, fotos, contenido del chat, redes sociales, permisos ni códigos de sala. Se puede editar, por lo que no constituye un certificado. Para una constancia verificable futura, validar los totales en un servidor, firmar el cierre y publicar únicamente la huella del informe con la versión de su formato. Evitar publicar recorridos o identificadores personales en Avalanche.

## Cierre versión 2

La bitácora v2 es el formato que genera la aplicación 1.3. El modo `ensayo` queda excluido del piloto. Los informes anteriores conservan su versión. Una jornada reanudada desde la versión anterior lleva la marca `parcial`. La recuperación y el cierre usan la misma sesión propietaria. En modo QR de ensayo la recarga conserva el puntero solo dentro de esa pestaña.

| Campo | Interpretación |
| --- | --- |
| `completos` | Pases móviles distintos de esta sala que terminaron Cazaluces o una dupla sincronizada. Repetir un juego o probar ambos cuenta una sola vez por pase. |
| `jugadoresDupla` | Pases con al menos una ronda sincronizada de dos celulares. |
| `duplasMoviles` | Rondas sincronizadas con dos pases móviles distintos. Cada ronda cuenta una vez. |
| `primerPase15s` | Rondas móviles donde la primera luz pasó de mano en los primeros 15 segundos de juego activo. Puede incluir duplas repetidas. La ayuda presencial solo puede observarla el equipo de terreno. |
| `habilitadosBrisa` | Pases con 10 luces en Cazaluces o dos encendidos en una ronda en dupla. Mide el desbloqueo del juego, no una entrega en Fuji. |

Los totales se calculan una vez por sala. No sumes jornadas para afirmar personas únicas. La estación solo puede contar actividad que observa. Si Cazaluces informa un error de sincronización, anota la incidencia y aparta el cierre para revisión. Los datos locales pueden conservar ese resultado aunque no haya llegado al celular.

Para comprobar un cierre descargado, usa `node scripts/check-history.mjs cierre.json`. El comando trabaja sin red. Revisa el formato, fechas, contadores y sumas por minuto. Devuelve una huella SHA-256 del archivo exacto y advertencias por ensayo, avance o cierre parcial. Para contrastar con una copia previa, agrega la huella que hayas guardado por separado como último argumento. El informe no permite reabrir la sala ni publica datos en una cadena. La recuperación de una sesión abierta depende del navegador y de Firebase.

## Comprobación

Ejecuta `node tests/report.cjs` después de compilar para revisar la exportación, los totales por minuto y el cierre sin duplicación. Para ensayar con el Firebase del laboratorio, define `WT_FIREBASE_TEST=arcade-welcome-trip-v2` y ejecuta `node tests/qr-local.mjs`. Para la Preview, define `WT_DEMO_URL` con el origen del laboratorio y ejecuta `node tests/qr.cjs`. El ensayo utiliza un puntaje sintético y cierra su sala.
