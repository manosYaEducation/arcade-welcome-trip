# Recuperar a Brisa desde otro dispositivo

La [versión 1.5](PILOTO-1.5.md) conserva los pasos de activación de la 1.4. El comprobante de seguimiento por siete días se ofrece por separado y no se requiere para jugar. El origen de la Preview actual es `https://arcade-welcome-trip-o1ptvzxda-alphadocere-gmailcoms-projects.vercel.app`. Si se cambia de dominio, revisa la lista permitida de Privy antes de la siguiente jornada.

La versión 1.4 conserva el modo invitado. El canje en Fuji es opcional y requiere una cuenta de juego, un resultado de una sala activa y confirmación del organizador. El visitante firma el consentimiento y el organizador cubre la comisión con AVAX de prueba.

El saldo del contrato es independiente de la sala. Lo que vuelve desde otro equipo es Brisa. El apodo, el personaje, los objetos locales y el récord se mantienen en el dispositivo original. Una mascota obtenida antes de activar el contrato sigue siendo local. Si se cerró la sala sin una entrega confirmada, el acceso por correo no puede inventar ese saldo.

## Preparación por única vez

### Cuenta de desarrollador

1. Abre [Privy Dashboard](https://dashboard.privy.io/) y crea una aplicación para Welcome Trip. Si el registro se queda esperando, consulta [el estado de Privy](https://status.privy.io/) y prueba en otro navegador actualizado o en el celular con datos móviles. Si el error persiste, anota el paso, hora de Chile, navegador, texto del error e identificador de incidencia si aparece. Escribe a [support@privy.io](mailto:support@privy.io) o pregunta en el [Slack de desarrolladores](https://privy.io/slack). Nunca compartas códigos, llaves privadas, sesión ni frase de recuperación.
2. Habilita [correo con código](https://docs.privy.io/authentication/user-authentication/login-methods/email), billeteras integradas de Ethereum y [Identity tokens](https://docs.privy.io/user-management/users/identity-tokens) en User management → Authentication → Advanced. La interfaz solicita crear la billetera de forma explícita. Usa la misma aplicación y el mismo método de acceso en ambos dispositivos. Si la política de la cuenta incluye verificación adicional de recuperación, la persona debe completarla.
3. Registra [el origen permitido](https://docs.privy.io/recipes/react/allowed-domains) completo de la Preview, con HTTPS y sin ruta. Confirma el dominio otra vez si cambia la URL. Evita comodines para dominios de otros proyectos y deja deshabilitados los usuarios de prueba al hacer un piloto real.

### Billetera del proyecto

1. Usa una billetera de navegador compatible con Ethereum en un perfil dedicado. Crea una dirección nueva solo para este piloto, sin activos reales, y protege su recuperación fuera de Welcome Trip. Nunca ingreses una llave en la aplicación, el chat, el repositorio o Vercel.
2. Selecciona [Avalanche Fuji C-Chain](https://build.avax.network/docs/primary-network), cadena 43113, y revisa las condiciones del [faucet oficial](https://build.avax.network/console/primary-network/faucet). Pide AVAX de prueba para esa dirección. La red principal usa otro identificador y el contrato la rechaza.
3. Abre `/entregas.html` en el navegador que tiene la billetera. Conecta y revisa la publicación. Si existe un contrato de esta edición, configura su dirección antes de iniciar una publicación nueva. Quien publica es el único emisor. Verifica red, dirección y comisión en la billetera. El monto transferido debe ser cero.
4. Firma solo si los datos coinciden. Copia la dirección que aparece al verificar el recibo y guárdala junto al identificador de transacción. La herramienta comprueba el código del contrato y el emisor en el nodo público. Si aparece pendiente, usa **Comprobar recibo**. La estimación de gas puede variar y no incluye el costo de los siguientes canjes.

### Configuración de la Preview

Configura únicamente estos valores públicos para el proyecto de laboratorio en Vercel.

| Variable | Valor |
| --- | --- |
| `WT_PRIVY_APP_ID` | App ID público de la aplicación de Privy. |
| `WT_PRIVY_CLIENT_ID` | Opcional. Client ID público del sitio si se creó un cliente específico. |
| `WT_BRISA_FUJI_ADDRESS` | Dirección confirmada del contrato. No corresponde a la dirección del administrador. |

No se usa un App Secret. No hay custodia, llave de emisión ni correo en variables de entorno. No cambies el App ID después de iniciar la edición. Reasignar el contrato a otro dejaría de consultar el saldo anterior. Guarda la dirección original y conserva su página de lectura si necesitas iniciar otra edición.

Entra a `/api/brisa` tras desplegar. Debe informar `chain=43113` junto al App ID y la dirección. Un campo vacío indica una configuración pendiente. La presencia de un ID no certifica el servicio. Verifica la llegada de un código y el vínculo con la billetera antes de invitar público. Usa el mismo dominio durante toda una jornada.

## Operación en la feria

1. Desde el computador abre la estación y proyecta únicamente la vista pública. En un celular escanea el QR y envía el personaje. Gana diez luces en Cazaluces o dos encendidos en una ronda de Pásame la luz. Las prácticas y la partida de escritorio sin pase no otorgan un derecho en la red.
2. En el celular abre **Brisa y mis juegos**, **Guardar a Brisa con mi correo** y **Entrar con mi correo**. Confirma el código directamente con Privy. Si es la primera vez, crea tu billetera de juego. Si ya tenías una, verifica que usaste el mismo correo antes de crear otra.
3. Verifica que la dirección del pase sea tuya. El piloto de canje es para adultos que aceptan divulgar su dirección y la huella del pase en una red pública. El titular firma la solicitud, sin pagar ni autorizar movimientos. La solicitud dura diez minutos.
4. En la estación abre **Administrar → Entregas de Brisa**. Conecta la billetera del proyecto, actualiza las solicitudes y compara la dirección con la del visitante. Revisa y firma una vez. No cierres la sala ni cambies de red mientras haya operaciones pendientes. Si venció el plazo, vuelve a solicitar desde el mismo celular.
5. Espera la entrega confirmada y comprueba **1 Brisa** en el celular. Recién entonces cierra la sala. Elimina sesiones del equipo compartido y conserva el comprobante sin publicarlo junto a datos de contacto.

## Prueba de regreso que importa

1. Cierra la sala, la estación y el primer dispositivo. Abre `/brisa.html` desde otro navegador sin datos anteriores. No uses un enlace de préstamo.
2. Entra con el mismo correo, comprueba la dirección y el saldo, inicia **Jugar con Brisa**. El juego relee Fuji antes del vuelo. El código de sala y la estación no participan.
3. Cierra sesión. Prueba otra cuenta y verifica que le corresponda Rotor. Si falla el nodo, el juego informa el problema y permite jugar de invitado.
4. Registra la fecha, versión y resultado agregado. Separa una ejecución local, una simulación de red y un canje realmente incluido en un bloque de Fuji.

## Pruebas reproducibles

- `pnpm install --frozen-lockfile --ignore-scripts`, `pnpm build`, `pnpm start` en Node 24 con pnpm 11. El servidor escucha en localhost.
- `node --test --test-isolation=none tests/identity.test.mjs tests/brisa-fuji.test.mjs` prueba tokens, red, firma y contrato.
- `node tests/brisa-web.cjs` comprueba la vista pública sin inicio de sesión.
- `node tests/brisa-return.cjs` prueba el formulario de correo y la lógica del servidor con credenciales firmadas de ensayo. La VM, el adaptador de correo y la sala son locales. Los sustitutos viven en tests y no forman parte de la publicación.
- Para probar con una sala real del laboratorio, habilita `WT_FIREBASE_TEST=arcade-welcome-trip-v2` y `WT_BRISA_E2E=fixture` solo en el entorno de pruebas y ejecuta `node tests/duo-station.cjs`. Este recorrido utiliza una estación y dos móviles simulados, sin correos reales ni transacciones en la red.
- `pnpm check:brisa` realiza la comprobación pública de solo lectura. Revisa [las restricciones del contrato](BRISA-FUJI.md) antes de una operación con firma.

## Flujo de datos

```mermaid
sequenceDiagram
    actor V as Visitante
    participant P as Privy
    participant W as Servidor de Welcome Trip
    participant F as Firebase de la feria
    actor A as Organizador
    participant B as BrisaFuji
    participant G as Vuelo de Brisa
    V->>P: Entrar con correo y código
    P-->>V: Sesión y cuenta vinculada
    V->>W: Tokens de acceso e identidad
    W->>W: Verificar firma, app, usuario y billetera
    W-->>V: Dirección confirmada
    V->>F: Solicitud firmada con vigencia breve
    F->>F: Revisar titular del pase, logro y plazo
    A->>F: Leer y revisar solicitud y resultado
    A->>B: Transacción autorizada por el emisor
    B->>B: Comprobar firma, plazo, pase y saldo previo
    B-->>V: Saldo disponible para consulta
    A->>F: Cerrar sala
    V->>P: Iniciar sesión desde otro equipo
    V->>W: Verificar la misma dirección
    G->>B: Verificar red, código y balanceOf
    B-->>G: Brisa o Rotor
```
