# Bitácora de la estación

Abre la [estación de prueba](https://arcade-welcome-trip-rb94sbbca-alphadocere-gmailcoms-projects.vercel.app/) en el computador. Usa un solo operador y una pestaña de estación por perfil de navegador. Para el público, abre el proyector desde el panel.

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

## Comprobación

Ejecuta `node tests/report.cjs` después de compilar para revisar la exportación, los totales por minuto y el cierre sin duplicación. Para ensayar con el Firebase del laboratorio, define `WT_FIREBASE_TEST=arcade-welcome-trip-v2` y ejecuta `node tests/qr-local.mjs`. Para la Preview, define `WT_DEMO_URL` con el origen del laboratorio y ejecuta `node tests/qr.cjs`. El ensayo utiliza un puntaje sintético y cierra su sala.
