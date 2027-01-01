// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";

/// @notice Insignia de juego personal para la C-Chain de prueba de Avalanche.
/// @dev El organizador confirma la partida y paga el gas. El titular consiente
/// por EIP-712. No se envían correos, códigos de sala ni UID a la red.
contract BrisaFuji is ERC1155 {
    uint256 public constant BRISA = 1;
    uint256 public constant FUJI = 43113;
    bytes32 private constant DOMINIO = keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    bytes32 private constant TIPO = keccak256("RecibirBrisa(address titular,bytes32 pase,uint64 vence)");

    // Sin setter. El código runtime es el mismo en todas las instalaciones.
    address public emisor;
    mapping(bytes32 => bool) public usado;

    error RedIncorrecta();
    error SinPermiso();
    error PaseInvalido();
    error YaEntregada();
    error FueraDePlazo();
    error SinConsentimiento();
    error Intransferible();
    event Entregada(address indexed titular, bytes32 indexed pase);

    constructor() ERC1155("") {
        if (block.chainid != FUJI) revert RedIncorrecta();
        emisor = msg.sender;
    }

    function dominio() public view returns (bytes32) {
        return keccak256(abi.encode(DOMINIO, keccak256("Welcome Trip"), keccak256("1"), block.chainid, address(this)));
    }

    function entregar(address titular, bytes32 pase, uint64 vence, bytes calldata firma) external {
        if (block.chainid != FUJI) revert RedIncorrecta();
        if (msg.sender != emisor) revert SinPermiso();
        if (titular == address(0) || pase == bytes32(0)) revert PaseInvalido();
        if (usado[pase] || balanceOf(titular, BRISA) != 0) revert YaEntregada();
        if (vence < block.timestamp || vence > block.timestamp + 15 minutes) revert FueraDePlazo();
        bytes32 digest = MessageHashUtils.toTypedDataHash(dominio(), keccak256(abi.encode(TIPO, titular, pase, vence)));
        if (ECDSA.recover(digest, firma) != titular) revert SinConsentimiento();
        usado[pase] = true;
        _mint(titular, BRISA, 1, "");
        emit Entregada(titular, pase);
    }

    function setApprovalForAll(address, bool) public pure override {
        revert Intransferible();
    }

    function _update(address from, address to, uint256[] memory ids, uint256[] memory valores) internal override {
        if (from != address(0)) revert Intransferible();
        super._update(from, to, ids, valores);
    }

    /// @dev Metadatos y arte autocontenidos para que la ficha sobreviva al cierre de la feria.
    function uri(uint256 id) public pure override returns (string memory) {
        if (id != BRISA) return "";
        string memory arte = Base64.encode(bytes(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="crispEdges">'
            '<path fill="#132440" d="M0 0h32v32H0z"/><path fill="#fcb85c" d="M20 4h6v2h2v6h-2v2h-6v-2h-2V6h2z"/>'
            '<path fill="#55dfcf" d="M1 25h11v1H1zm15 2h14v1H16zM7 29h11v1H7z"/>'
            '<path fill="#fff9e8" d="M4 16h7v-5H9V7h4v2h3v3h2v2h2v-2h5v2h1v4h-2v3h-4v2h-8v-2H8v-2H4z"/>'
            '<path fill="#91b4d5" d="M9 15h5v2h4v3h-6v-2H9z"/><path fill="#15244a" d="M23 14h1v2h-1zM8 6h4v2H8z"/>'
            '<path fill="#ff9858" d="M26 16h4v2h-4zM18 23h3v1h-3z"/></svg>'
        ));
        return string.concat("data:application/json;base64,", Base64.encode(abi.encodePacked(
            '{"name":"Brisa | Welcome Trip","description":"Alpha Arcade. Personal, non-transferable game companion on Avalanche Fuji testnet. No cash value.","image":"data:image/svg+xml;base64,',
            arte, '"}'
        )));
    }
}
