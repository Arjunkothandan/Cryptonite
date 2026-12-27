// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CertificateRegistry
 * @notice Educational prototype for "Cryptonite: Build, Break & Lock".
 *         Demonstrates SHA-256 hash registration, integrity verification,
 *         hash-linked block records, admin-only access control, revocation,
 *         and Solidity event audit trails.
 *
 * SECURITY NOTICE:
 * - Use FICTIONAL workshop data only. Never store real personal records on-chain.
 * - A matching hash proves data integrity against the registered fingerprint,
 *   NOT that the certificate's claims are true or that the issuer is genuine.
 * - Production systems require issuer governance, key rotation, privacy controls,
 *   and independent security auditing.
 */
contract CertificateRegistry {
    address public admin;

    struct Certificate {
        string certId;
        bytes32 recordHash;      // SHA-256 digest of the canonical certificate record
        bytes32 previousHash;    // Hash link to the previous registered record
        uint256 blockIndex;      // Sequential record index (1-based)
        uint256 issuedAt;        // Block timestamp at registration
        address issuedBy;        // Account that issued the record
        bool exists;
        bool revoked;
        uint256 revokedAt;
        string revokeReason;
    }

    mapping(string => Certificate) private certificates;
    string[] private certIds;
    bytes32 public latestHash;

    event CertificateIssued(
        string indexed certIdIndexed,
        string certId,
        bytes32 recordHash,
        bytes32 previousHash,
        uint256 blockIndex,
        address indexed issuedBy,
        uint256 timestamp
    );

    event CertificateRevoked(
        string indexed certIdIndexed,
        string certId,
        address indexed revokedBy,
        string reason,
        uint256 timestamp
    );

    event AdminTransferred(
        address indexed previousAdmin,
        address indexed newAdmin,
        uint256 timestamp
    );

    modifier onlyAdmin() {
        require(msg.sender == admin, "AccessControl: caller is not the admin");
        _;
    }

    constructor() {
        admin = msg.sender;
        latestHash = bytes32(0); // Genesis link
    }

    /**
     * @notice Issue a new fictional certificate record. Admin only.
     * @param certId Unique identifier (e.g., "CRYPT-2026-001").
     * @param recordHash SHA-256 fingerprint of the canonical certificate text.
     */
    function issueCertificate(
        string calldata certId,
        bytes32 recordHash
    ) external onlyAdmin {
        require(bytes(certId).length > 0, "CertificateRegistry: empty certId");
        require(recordHash != bytes32(0), "CertificateRegistry: empty hash");
        require(!certificates[certId].exists, "CertificateRegistry: certId already exists");

        uint256 nextIndex = certIds.length + 1;
        bytes32 prev = latestHash;

        certificates[certId] = Certificate({
            certId: certId,
            recordHash: recordHash,
            previousHash: prev,
            blockIndex: nextIndex,
            issuedAt: block.timestamp,
            issuedBy: msg.sender,
            exists: true,
            revoked: false,
            revokedAt: 0,
            revokeReason: ""
        });

        certIds.push(certId);
        latestHash = recordHash;

        emit CertificateIssued(
            certId,
            certId,
            recordHash,
            prev,
            nextIndex,
            msg.sender,
            block.timestamp
        );
    }

    /**
     * @notice Verify a certificate by comparing the submitted SHA-256 hash
     *         against the stored hash and checking revocation status.
     * @return status One of: "VERIFIED", "HASH_MISMATCH", "REVOKED", "NOT_FOUND"
     */
    function verifyCertificate(
        string calldata certId,
        bytes32 submittedHash
    ) external view returns (string memory status, bytes32 storedHash, uint256 issuedAt, address issuedBy) {
        Certificate memory cert = certificates[certId];
        if (!cert.exists) {
            return ("NOT_FOUND", bytes32(0), 0, address(0));
        }
        if (cert.revoked) {
            return ("REVOKED", cert.recordHash, cert.issuedAt, cert.issuedBy);
        }
        if (cert.recordHash != submittedHash) {
            return ("HASH_MISMATCH", cert.recordHash, cert.issuedAt, cert.issuedBy);
        }
        return ("VERIFIED", cert.recordHash, cert.issuedAt, cert.issuedBy);
    }

    /**
     * @notice Revoke a previously issued certificate. Admin only.
     */
    function revokeCertificate(
        string calldata certId,
        string calldata reason
    ) external onlyAdmin {
        require(certificates[certId].exists, "CertificateRegistry: certId not found");
        require(!certificates[certId].revoked, "CertificateRegistry: already revoked");

        certificates[certId].revoked = true;
        certificates[certId].revokedAt = block.timestamp;
        certificates[certId].revokeReason = reason;

        emit CertificateRevoked(
            certId,
            certId,
            msg.sender,
            reason,
            block.timestamp
        );
    }

    /**
     * @notice Transfer administrator role to another account. Admin only.
     */
    function transferAdmin(address newAdmin) external onlyAdmin {
        require(newAdmin != address(0), "CertificateRegistry: zero address");
        address oldAdmin = admin;
        admin = newAdmin;
        emit AdminTransferred(oldAdmin, newAdmin, block.timestamp);
    }

    function getCertificate(string calldata certId) external view returns (Certificate memory) {
        require(certificates[certId].exists, "CertificateRegistry: certId not found");
        return certificates[certId];
    }

    function getCertificateCount() external view returns (uint256) {
        return certIds.length;
    }

    function getCertificateIdAt(uint256 index) external view returns (string memory) {
        require(index < certIds.length, "CertificateRegistry: index out of bounds");
        return certIds[index];
    }
}
