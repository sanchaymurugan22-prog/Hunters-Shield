// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Hunter's Shield evidence registry
/// @notice Stores fingerprints (Merkle roots of evidence file hashes) with the time they were sealed.
/// Only fingerprints are stored: no files, names or numbers. Optional: by default the backend
/// writes the fingerprint into a plain transaction, which needs no contract.
contract EvidenceRegistry {
    address public immutable relayer;
    mapping(bytes32 => uint256) public sealedAt;

    event Anchored(bytes32 indexed root, uint256 timestamp);

    constructor() {
        relayer = msg.sender;
    }

    function anchor(bytes32 root) external {
        require(msg.sender == relayer, "only the Hunter's Shield relayer");
        require(sealedAt[root] == 0, "already sealed");
        sealedAt[root] = block.timestamp;
        emit Anchored(root, block.timestamp);
    }
}
