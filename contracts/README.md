# Evidence contract

Built in step 15. A small Solidity contract on Polygon Amoy (test network) that records the
Merkle root of a batch of evidence fingerprints (SHA-256). Anyone can later check that a file
in the Evidence Locker has not been changed. No personal data ever goes on-chain: only hashes.
