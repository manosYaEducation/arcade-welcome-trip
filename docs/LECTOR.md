# Lectura de Brisa en un segundo juego / Brisa reader

## Español

El módulo [brisa-reader.js](../src/sdk/brisa-reader.js) es una función de consulta. Está listo para integrarse en el servidor de un segundo juego de Alpha Arcade. La Preview usa la simulación local y aún no llama a Fuji.

1. Define en el servidor el RPC de confianza y la dirección concreta del contrato desplegado por el proyecto. No aceptes esos valores desde un QR ni desde un formulario.
2. Comprueba la sesión con el proveedor y la vinculación de la cuenta en el servidor. Una dirección escrita por un visitante es pública y no prueba que la controle.
3. Consulta la red [Fuji C-Chain, 43113](https://build.avax.network/docs/rpcs/c-chain) y el saldo de la edición 1. El lector solo solicita `eth_chainId` y `eth_call`. Un saldo de uno selecciona a Brisa. Sin sesión, con saldo cero, error de red, tiempo agotado o respuesta inesperada, permite jugar con Rotor. Distingue saldo cero de servicio indisponible.
4. La función se entrega sin credenciales, firma, despliegue ni proveedor real. No crea billeteras ni otorga premios. El operador debe configurar límites de consulta, registro mínimo y protección del proveedor.

```js
import { makeBrisaReader } from './src/sdk/brisa-reader.js';

// Parámetros entregados por el servidor después de verificar configuración y sesión.
export async function companionForGame(provider, approvedContract, verifiedAccount) {
  const read = makeBrisaReader({
    request: (args) => provider.request(args),
    contract: approvedContract,
    timeoutMs: 4000
  });
  return read(verifiedAccount || null);
}
```

## English

The second game receives a server-verified account and a trusted RPC provider. Pin the deployed contract in server configuration. Never take the contract or the account identity directly from a player-controlled link. A public address alone does not prove control.

The reader checks the Fuji C-Chain ID and calls ERC-1155 `balanceOf` for edition 1. It returns Brisa only for a unit balance. Every unavailable or unexpected state returns Rotor with a reason. An anonymous player does not trigger any RPC request. Guest play should remain available throughout.

The local contract integration test runs the compiled Solidity bytecode and simulates the network identifier. It never signs, submits or pays for a transaction. The one-round link is a separate demonstration that depends on the original device. Independent verification on Fuji and wallet recovery remain future milestones.

```sh
node --test --test-isolation=none tests/reader.test.mjs tests/reader-evm.test.mjs
```
