# Brisa en Avalanche Fuji

Esta rama contiene el contrato, el lector y una prueba aislada. Mantiene separadas la mascota de demostración de la versión 1.3 y la entrega persistente en Fuji. El identificador ERC‑1155 de Brisa es 1. Se necesita una transacción exitosa para cada entrega.

## Reproducir la comprobación

Con Node 24 y pnpm 11, ejecuta `pnpm install --frozen-lockfile --ignore-scripts` y `node --test --test-isolation=none tests/brisa-fuji.test.mjs`. La prueba usa dos cuentas desechables, un operador y una máquina virtual en memoria. Revisa que la misma dirección conserve una unidad siete días simulados después. Una cuenta distinta ve cero.

`node scripts/preflight-brisa.mjs` usa únicamente métodos de lectura en el [RPC de Fuji](https://build.avax.network/docs/primary-network). Compara la huella del código ejecutable devuelto por `eth_call` con el resultado del compilador. La estimación de gas cambia con la red. La llamada de ensayo no publica un contrato ni genera un recibo.

- [Prueba del contrato en memoria](../evidence/1.4/brisa-contract.json)
- [Simulación en el nodo de Avalanche](../evidence/1.4/brisa-preflight.json)
- [Código Solidity](../contracts/BrisaFuji.sol)
- [Lector, comprobación de firma y recibos](../src/fuji/chain.js)

## Autorización

1. La dirección que crea el contrato queda como emisor. Se recomienda una billetera separada, sin activos reales, protegida por el organizador. El código rechaza cualquier cadena distinta de 43113.
2. El titular firma un mensaje [EIP-712](https://eips.ethereum.org/EIPS/eip-712) para recibir a Brisa en una dirección concreta. El consentimiento queda ligado a la red, al contrato, a la huella de un pase y a un plazo breve. No autoriza transferencias de activos. La aplicación pide diez minutos y el contrato limita el plazo restante a quince.
3. El emisor revisa el pase obtenido y firma la entrega. Solo el emisor paga gas de prueba. El contrato no conoce los resultados de la partida. La operación confía en que quien administra la estación verifique el derecho y utilice el identificador del pase correcto.
4. El contrato prohíbe transferencias y aprobaciones. Cada pase y dirección solo pueden recibir una unidad en esta edición. El correo, el apodo y el código de la sala no aparecen en el mensaje firmado ni se escriben en la cadena. La dirección, la huella del pase, la firma y la transacción quedan visibles en la red. El identificador seudónimo no equivale a anonimato.
5. El lector comprueba la red, dirección fijada, código desplegado, dominio y saldo. Una falla de conexión no acredita saldo. El siguiente juego puede consultar el saldo cuando la sala ya no existe.

## Límites

La edición usa una cuenta de Ethereum con firma ECDSA. No admite cuentas de contrato, migración de billeteras, revocación administrativa ni rotación del emisor. Si se pierde la cuenta emisora, las unidades ya emitidas siguen consultables y una edición nueva requiere otro contrato. Registrar la dirección de cada edición antes de cambiar la configuración. La persistencia dura mientras la red de pruebas conserve su estado. No existe garantía de conservación indefinida, valor comercial ni auditoría externa.
