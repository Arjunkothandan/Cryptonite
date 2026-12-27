// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title VulnerableCertificateRegistry
 * @notice WARNING — INTENTIONALLY VULNERABLE TEACHING CONTRACT!
 *         FOR LOCAL WORKSHOP / REMIX VM USE ONLY. DO NOT DEPLOY TO PRODUCTION.
 *
 * This contract demonstrates Broken Access Control (OWASP / SWC-105):
 *   - Missing `onlyAdmin` modifier on `issueCertificate`
 *   - Missing `onlyAdmin` modifier on `revokeCertificate`
 *   - Missing duplicate check allows overwriting existing certificates
 *
 * Compare directly with `CertificateRegistry.sol` in Module 06 (Access Control).
 */
contract VulnerableCertificateRegistry {
    address public admin;

    struct Record {
        string certId;
        bytes32 recordHash;
        address issuedBy;
        bool revoked;
    }

    mapping(string => Record) public records;

    event CertificateIssuedInsecurely(string certId, bytes32 recordHash, address caller);
    event CertificateRevokedInsecurely(string certId, address caller);

    constructor() {
        admin = msg.sender;
    }

    // BUG 1: No `onlyAdmin` check — ANY account can issue or overwrite a certificate!
    function issueCertificate(string calldata certId, bytes32 recordHash) external {
        records[certId] = Record({
            certId: certId,
            recordHash: recordHash,
            issuedBy: msg.sender,
            revoked: false
        });
        emit CertificateIssuedInsecurely(certId, recordHash, msg.sender);
    }

    // BUG 2: No `onlyAdmin` check — ANY account can revoke someone else's certificate!
    function revokeCertificate(string calldata certId) external {
        records[certId].revoked = true;
        emit CertificateRevokedInsecurely(certId, msg.sender);
    }
}
