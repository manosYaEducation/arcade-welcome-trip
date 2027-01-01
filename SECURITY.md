# Reglas internas de seguridad y privacidad

Aplican al modo invitado, la plaza, los ensayos y el piloto voluntario. El piloto admite únicamente AVAX de prueba en Fuji. No hay ventas ni premios convertibles en dinero.

## Seguimiento voluntario 1.5

- Mantén el acceso de invitado y la entrega separados de la medición. El canje es opcional y el uso de comprobantes privados requiere un consentimiento adicional de participantes adultos. El panel solo sirve para revisar archivos. No entrega mascotas ni controla la sala.
- `/demo.html` usa una secuencia sintética de botones como ejemplo. `/fuji.html` usa un firmante descartable sin fondos, solo por una llamada. El nodo público puede ver la IP y el mensaje sintético. No considerar ningún resultado de estas vistas para el piloto.
- El emisor de la edición es de confianza explícita. Comprobar su dirección, la red y el bytecode desde una fuente independiente antes del evento. Revisar cada entrega fuera del proyector. El recálculo de botones es opcional y no autoriza una transacción. El vínculo de una partida validada con la autorización de canje queda pendiente. No automatizar la firma.
- Un comprobante de canje apunta a una transacción pública. La firma de vuelo EIP-712 usa el dominio `Welcome Trip - Vuelo`, distinto de `Welcome Trip` en la entrega. El mensaje de vuelo no puede consumirse como autorización de canje. Su firma permite recuperar una dirección. Tratar los dos archivos como información privada. Nunca cargarlos en GitHub, el directorio público de Vercel o el formulario de un grant.
- Los bloques de un vuelo no son un certificado de hora de firma. La verificación no descarta una declaración sobre bloques pasados. Informar aparte los regresos que cuenten con corroboración de juego. El cierre de sala y la marca de ensayo son datos locales que admiten modificación. Operar una sola edición por piloto y evitar cierres simultáneos.
- Para revisar una cohorte se consultan el contrato, transacciones y bloques en un nodo público que puede ver la IP del administrador. Los archivos completos y las firmas de regreso se procesan en el navegador. El resumen contiene solo cifras, con riesgo de reidentificación en grupos pequeños. Revisarlas antes de difundir y eliminar las copias privadas de acuerdo con el plazo informado.
- Ver el [procedimiento de medición, retiro y publicación](docs/PILOTO-1.5.md). La edad y el consentimiento se confirman con el operador. Una casilla por sí sola no verifica la edad.

## Piloto 1.4

- Separa la billetera del organizador de cualquier cuenta con fondos reales. El organizador verifica cada solicitud y autoriza una única transacción de valor cero con comisión en Fuji. El proyecto no pide, almacena ni recibe llaves privadas. Nunca firmes desde el proyector.
- El ingreso con correo usa el SDK de Privy y la verificación de ambos tokens firmados en el servidor. Se exige coincidencia de aplicación, emisor, titular y vigencia. Con más de una billetera integrada de Ethereum la aplicación se detiene. No se registran tokens, correos ni datos de la sesión en los informes.
- El acceso opcional con billetera externa requiere usar esa misma cuenta al volver. El SDK de correo solo se importa después de elegir el acceso por Privy. El segundo juego liga la dirección a la sesión y consulta la red pública de prueba sin usar Firebase. Si falla la consulta, no conserva una acreditación anterior.
- Las solicitudes activas se guardan bajo `rooms/$code/brisa/$uid`. Solo el visitante escribe la suya si ya obtuvo el resultado. Solo ese visitante y el dueño de la sala pueden leerla. Las reglas revisan el formato, el plazo y el puntaje. El operador y el contrato verifican la firma. Un texto con formato de firma no acredita la posesión de una billetera.
- El derecho queda vinculado a un pase de sala y a la dirección. Una persona puede tener varias cuentas. No se acredita identidad civil ni asistencia física mediante el contrato. Una estación maliciosa podría inventar el puntaje. El emisor es de confianza y debe revisar el pase. El consentimiento de mayoría de edad es declarativo.
- La solicitud incluye dirección pública, firma y vencimiento. El emisor puede ver la relación con el pase de la sala. El cierre elimina la solicitud de Firebase. Los datos publicados en la red de prueba no se pueden borrar desde el panel. Una firma ya enviada conserva validez hasta el vencimiento aunque se cierre la pestaña.
- La política de seguridad de las páginas de correo y firma limita las fuentes de scripts. Publicar únicamente los archivos de la carpeta de preparación que produce `pnpm stage:lab`. No incluir artefactos de pruebas, archivos de configuración privados ni scripts de desarrollo. Antes de usar con visitantes, revisar la configuración de Privy y la [guía del piloto](docs/RECUPERACION.md).

## Acceso mínimo por función

| Recurso | Quién puede usarlo | Límite y cierre |
| --- | --- | --- |
| Plaza de feria | La sesión anónima que creó la sala administra sus pases, puntajes, puestos y publicaciones. | El código de ingreso no otorga permisos de administración. Los permisos de sesión duran hasta 12 horas. |
| Teléfono | El visitante registra su propio personaje, envía su mensaje y lee sus resultados. | Un mensaje pendiente queda fuera del proyector. Requiere aprobación de la estación. |
| Proyector | La estación copia la plaza pública o el lienzo de juego. | Nunca copiar el panel, los datos privados de conexión, el DOM completo ni el video de la cámara. |
| Invitación de dupla | El primer invitado que confirma la entrada recibe el asiento B. El anfitrión controla A. | Enlace de un uso con 128 bits al azar. Ingreso por cinco minutos. Sesión hasta quince minutos, con máximo veinte rondas en la interfaz. |
| Ronda en línea | Cada participante escribe su control. Solo el anfitrión confirma la fase y el puntaje. | El rol B no puede modificar la puntuación ni ocupar el asiento A. Si el anfitrión sale, termina la sala. |
| Contrato local | Solo el emisor ficticio puede entregar una unidad de la edición 1 a cada cuenta de prueba. | Entregas repetidas, transferencias y aprobaciones se rechazan. El saldo local no acredita propiedad real. |
| Dupla con dos celulares | La estación escribe los dos acumulados en una operación. Cada visitante lee su propio resultado. | Las reglas validan pertenencia, rangos y un aumento de una ronda. Una estación modificada aún puede inventar resultados. |
| Recálculo de botones | La pareja decide si comparte el estado de los dos botones durante 45 segundos. La función vuelve a ejecutar el motor. | El cálculo es público y repetible. No puede autorizar entregas, identificar a la dupla o demostrar que jugó sin ayuda. |
| Prueba en Fuji | La página de prueba consulta un nodo público tras una acción del visitante. Solo utiliza bytecode del ensayo, cuentas ficticias y un bloque consultado. | No pide firma, claves ni conexión a una billetera. La respuesta depende del nodo. No hay transacción, saldo permanente ni acreditación del piloto. |

### Límites del laboratorio 1.3

- El cálculo opcional recibe una versión y una secuencia de 2.700 estados de botones. Rechaza otros campos, incluidos nombres, puntajes, sala y cuentas. No escribe en Firebase, no emite registros desde el código y no usa datos de cámara. El alojamiento y el nodo público pueden procesar metadatos de conexión. La IP no se anonimiza por omitir cookies.
- El modo invitado y el canje local funcionan sin el recálculo. Para hacer una entrega real se necesita autenticar al emisor y al titular, emitir un desafío único por ronda, limitar intentos en servidor y consumir su derecho una sola vez. Repetir un cálculo correcto o modificar el almacenamiento local jamás debe otorgar un activo.
- Al cerrar, la estación borra la sala y guarda hasta diez cierres agregados en su navegador. Si aún se está escribiendo un resultado, se detiene el cierre. El archivo exportado es editable. Una huella tomada aparte permite comparar dos copias. Tampoco prueba quién produjo los datos.
- El lector del segundo juego limita el plazo de la consulta y admite un proveedor que reciba `{signal}` en su segundo parámetro. Si la red responde tarde, no se inicia la lectura del saldo. Un proveedor que ignore la señal puede seguir procesando una solicitud ya enviada.

### Reglas operativas

1. **Separar entornos.** Usar la rama de entrega y el proyecto de ensayo. Para pruebas locales usar `?prueba=1`. Para probar el QR con conectividad usar `?prueba=qr` y cerrar la sala al terminar. Conservar la rama histórica sin cambios.
2. **Minimizar datos.** La dupla comparte controles binarios, diseño numérico del personaje, marcas de tiempo y estado de la ronda. El apodo, documento, contacto, correo, dirección de cuenta y video quedan fuera de ese intercambio. El proveedor de red puede procesar metadatos técnicos como IP. En la feria, no pedir datos sensibles. El Instagram es optativo y pasa por la moderación de la plaza.
3. **Proteger invitaciones.** El código se comparte por el fragmento `#dupla=…` del enlace. El invitado lo retira de la barra tras aceptar. Quien lo reciba primero puede ocupar el cupo. Compartirlo por un canal privado y crear otra sala si se filtró. No registrar enlaces completos, tokens, UID ni ejemplos de contactos reales. Nunca usar el QR de invitación en una captura pública de una ronda activa.
4. **Validar en Firebase.** La raíz niega lecturas y escrituras. Conservar las comprobaciones de rol, edad de sala, tipos, campos válidos y pertenencia. Corroborar los cambios de [database.rules.json](database.rules.json) en una sala aislada. No publicar reglas generales de desarrollo. No usar el PIN del panel como sustituto de la autorización de servidor. El PIN solo limita el acceso casual a esa interfaz local.
5. **Cámara por decisión explícita.** El modo de manos solicita solo video. Procesa coordenadas en el navegador y no almacena imágenes ni graba. La dependencia de visión se carga desde los archivos locales. Su función de red solo acepta lecturas de recursos de memoria del mismo origen. No desactivar la prueba que detecta solicitudes externas. Al salir, denegar, perder visibilidad, cambiar a botones o vencer el turno, liberar las pistas de video y cerrar el detector. Si el permiso se concede tarde, cerrar esa pista también.
6. **Cerrar y limpiar.** La salida normal de J1 elimina la dupla. J2 retira su presencia. Al conectar se solicita la misma limpieza al desconectar. El cierre normal intenta eliminar la cuenta anónima creada exclusivamente para la dupla. Se trata de limpieza de mejor esfuerzo. El límite de acceso por tiempo no garantiza eliminación física. Revisar residuos antes y después de un piloto. En la estación de feria usar **Cerrar sala**. Borrar los pases locales de demostración con **Reiniciar demo** al compartir un equipo.
7. **Tratar puntajes como datos de prueba.** El cliente anfitrión calcula el juego. El navegador puede alterar su almacenamiento. La práctica no suma al ranking y puede demostrar el canje ficticio. No intercambiar estos datos por premios de valor. Antes de habilitar canjes reales se requiere una autoridad externa que valide ronda, beneficiario, edición, vencimiento y uso único.
8. **Secretos y distribución.** No agregar secretos a Git, HTML, capturas, registros ni variables `VITE_*`. La configuración de la aplicación web de Firebase es pública. Las reglas son el límite de autorización. Excluir archivos de entorno, perfiles de Vercel, archivos de servicio, registros y salidas de pruebas con invitaciones. Mantener los paquetes fijados y revisar las licencias antes de actualizar el modelo.
9. **Despliegues.** Revisar el proyecto y la rama, ejecutar pruebas locales y validar reglas antes de aplicarlas. Publicar primero una Preview aislada. Una actualización de reglas afecta al proyecto de Firebase compartido por sus previews. Comparar la versión desplegada y agregar únicamente las rutas previstas.
10. **Sin fondos en esta versión.** No solicitar frases de recuperación, claves ni AVAX. No incluir firmas en el navegador. Una integración real deberá separar el emisor, los controles de abuso, los límites del patrocinador y la cuenta del visitante. No subir información de asistencia o contacto a una red pública.

## Préstamo de Brisa por una ronda

- La raíz del servicio sigue cerrada. En `/flights` una sesión anónima crea el enlace y una única sesión invitada ocupa el cupo. El pase de vuelo queda fuera de las lecturas públicas. Las reglas usan la hora del servidor y limitan el acceso a 120 segundos. El reloj en la pantalla es orientativo.
- Tratar el fragmento `#vuelo=…` y el QR como invitaciones privadas. Una foto permite intentar ocupar el cupo. Las cuatro cifras sirven para comparar ambas pantallas, carecen de valor como secreto o firma. Si no coinciden, cancelar y crear un enlace nuevo.
- El anfitrión confirma expresamente y la aplicación consulta otra vez el saldo local. Se comparte una apariencia numérica, el efecto visual, la edición y el resultado de prueba. El invitado juega una vez en la interfaz sin incorporar a Brisa a su inventario. El cierre y la desconexión intentan retirar el enlace. El vencimiento de acceso por sí solo no garantiza la eliminación física.
- El navegador puede reconstruir el contrato local a partir de marcas editables del pasaporte. Alterar el cliente permitiría falsear la entrega o reproducir la apariencia. No usar ese dato, los códigos de puesto ni los resultados para entregar premios de valor o acreditar una compra.
- Para un piloto en Fuji se requiere validar sesión, cuenta, hito de juego y canje único en un servidor. Configurar allí el contrato y el proveedor de confianza. El [lector de Brisa](docs/LECTOR.md) solo consulta `eth_chainId` y `eth_call` para la red 43113. Mantener el juego sin cuenta como alternativa y evitar publicar datos de contacto, imágenes o recorridos en la cadena.

## Qué comprobar antes de un evento

- El segundo dispositivo solo ve su lado, la apariencia genérica de la dupla y el juego. Un tercer dispositivo no entra.
- Cerrar o invalidar una invitación al detectar una entrada incorrecta. Verificar las condiciones de luz y distancia de dos personas reales. Mantener botones disponibles.
- Ensayar con al menos una red móvil y otra conexión. Verificar cuotas del proyecto y preparar una alternativa presencial.
- Mantener un operador responsable de la moderación y una ruta para retirar contenido. Indicar de forma visible qué información se muestra.
- No presentar datos de prueba como visitantes reales. El reporte no certifica capacidad para cientos de conexiones simultáneas.

## Incidente

Cerrar la sala y ocultar el proyector si se expuso información. Retirar el mensaje de la plaza, invalidar invitaciones y suspender el piloto si es necesario. Avisar en privado a quien administra el proyecto. Para reproducir, anotar versión, paso y hora aproximada sin conservar imágenes, enlaces, perfiles de asistentes ni identificadores reales. Corregir en una rama, crear una prueba de regresión y volver a validar antes de reabrir.
