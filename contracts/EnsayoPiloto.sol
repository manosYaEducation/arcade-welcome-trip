// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {BrisaFuji} from "./BrisaFuji.sol";

/// El segundo juego depende únicamente de la interfaz estándar balanceOf.
interface ISaldoBrisa {
    function balanceOf(address cuenta, uint256 id) external view returns (uint256);
}

contract LectorDeVuelo {
    function leer(address coleccion, address cuenta) external view returns (uint256) {
        return ISaldoBrisa(coleccion).balanceOf(cuenta, 1);
    }

    function emisorAjeno(BrisaFuji ficha, address cuenta, bytes32 pase, uint64 hasta, bytes memory firma)
        external returns (bool)
    {
        try ficha.entregar(cuenta, pase, hasta, firma) { return false; }
        catch (bytes memory reason) { return bytes4(reason) == BrisaFuji.SinPermiso.selector; }
    }
}

/// Constructor destinado solo a eth_call. Los contratos y saldos existen durante esa llamada.
contract EnsayoPiloto {
    struct Informe {
        uint256 red;
        uint256 bloque;
        uint256 instante;
        bytes32 codigo;
        bytes32 creacion;
        uint256 antes;
        uint256 a;
        uint256 b;
        bool duplicado;
        bool tercero;
        bool permiso;
        bool gastado;
    }

    constructor(bytes32 pase, uint64 hasta, bytes memory firma) {
        require(block.chainid == 43113 && block.timestamp + 60 == hasta);
        BrisaFuji ficha = new BrisaFuji();
        LectorDeVuelo juego = new LectorDeVuelo();
        Informe memory resultado;
        resultado.red = block.chainid;
        resultado.bloque = block.number;
        resultado.instante = block.timestamp;
        resultado.codigo = address(ficha).codehash;
        resultado.creacion = keccak256(type(BrisaFuji).creationCode);
        resultado.antes = juego.leer(address(ficha), msg.sender);
        resultado.tercero = juego.emisorAjeno(ficha, msg.sender, pase, hasta, firma);

        // La autorización para un pase no sirve para otro.
        try ficha.entregar(msg.sender, keccak256(abi.encode(pase)), hasta, firma) { revert(); }
        catch (bytes memory reason) {
            resultado.permiso = bytes4(reason) == BrisaFuji.SinConsentimiento.selector;
        }
        ficha.entregar(msg.sender, pase, hasta, firma);
        try ficha.entregar(msg.sender, pase, hasta, firma) { revert(); }
        catch (bytes memory reason) {
            resultado.duplicado = bytes4(reason) == BrisaFuji.YaEntregada.selector;
        }
        resultado.a = juego.leer(address(ficha), msg.sender);
        resultado.b = juego.leer(address(ficha), address(0xB15A));
        resultado.gastado = ficha.usado(pase);
        bytes memory datos = abi.encode(resultado);
        assembly { return(add(datos, 32), mload(datos)) }
    }
}
