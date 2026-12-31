// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";

/// @dev Ejemplo local para dos juegos propios. El emisor es simulado y se confía
/// en su validación externa de la partida. El contrato no conoce el resultado.
contract BrisaPrueba is ERC1155 {
    uint256 public constant BRISA = 1;
    address public immutable emisor;
    error SinPermiso();
    error YaEntregada();
    error Intransferible();

    constructor() ERC1155("") {
        emisor = msg.sender;
    }

    function entregar(address jugador) external {
        if (msg.sender != emisor) revert SinPermiso();
        if (balanceOf(jugador, BRISA) != 0) revert YaEntregada();
        _mint(jugador, BRISA, 1, "");
    }

    function setApprovalForAll(address, bool) public pure override {
        revert Intransferible();
    }

    // La ruta interna común también cubre transferencias por lote.
    function _update(address from, address to, uint256[] memory ids, uint256[] memory valores)
        internal override
    {
        if (from != address(0)) revert Intransferible();
        super._update(from, to, ids, valores);
    }
}
