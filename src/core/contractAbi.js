/**
 * Minimal ABI for CertificateRegistry.sol — used when optionally connecting
 * MetaMask / ethers.js to a deployed Remix or Sepolia contract.
 */
export const CERTIFICATE_REGISTRY_ABI = [
  'function admin() view returns (address)',
  'function latestHash() view returns (bytes32)',
  'function issueCertificate(string certId, bytes32 recordHash)',
  'function verifyCertificate(string certId, bytes32 submittedHash) view returns (string status, bytes32 storedHash, uint256 issuedAt, address issuedBy)',
  'function revokeCertificate(string certId, string reason)',
  'function getCertificateCount() view returns (uint256)',
  'function getCertificateIdAt(uint256 index) view returns (string)',
  'event CertificateIssued(string indexed certIdIndexed, string certId, bytes32 recordHash, bytes32 previousHash, uint256 blockIndex, address indexed issuedBy, uint256 timestamp)',
  'event CertificateRevoked(string indexed certIdIndexed, string certId, address indexed revokedBy, string reason, uint256 timestamp)'
];
