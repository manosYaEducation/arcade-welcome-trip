// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
import {BrisaPrueba} from "./BrisaPrueba.sol";

// Una aplicación distinta del emisor. No conoce al jugador ni recibe resultados.
contract LectorDeVuelo {
    function leer(BrisaPrueba brisa, address jugador) external view returns (uint256) {
        return brisa.balanceOf(jugador, 1);
    }
    function probarPermiso(BrisaPrueba brisa, address otro) external returns (bool) {
        try brisa.entregar(otro) {return false;}
        catch (bytes memory reason) {return bytes4(reason) == BrisaPrueba.SinPermiso.selector;}
    }
}

// Constructor de prueba para eth_call sin destinatario. La aplicación nunca lo transmite
// como transacción. El nodo devuelve la respuesta y descarta el estado al terminar.
contract EnsayoFuji {
    constructor() {
        BrisaPrueba brisa = new BrisaPrueba();
        LectorDeVuelo juego = new LectorDeVuelo();
        address a = address(0x11000a);
        address b = address(0x11000b);
        uint256 antes = juego.leer(brisa,a);
        brisa.entregar(a);
        bool duplicado;
        try brisa.entregar(a) {} catch (bytes memory reason) {
            duplicado = bytes4(reason) == BrisaPrueba.YaEntregada.selector;
        }
        bool restringido = juego.probarPermiso(brisa,b);
        bytes memory informe = abi.encode(
            block.chainid, block.number, block.timestamp, antes, juego.leer(brisa,a),
            juego.leer(brisa,b), duplicado, restringido
        );
        assembly ("memory-safe") {return(add(informe,32),mload(informe))}
    }
}
