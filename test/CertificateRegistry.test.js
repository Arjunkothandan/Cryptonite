/**
 * Hardhat / Mocha test suite for CertificateRegistry and VulnerableCertificateRegistry.
 * Run with: npx hardhat test
 * (Requires Hardhat + @nomicfoundation/hardhat-toolbox installed locally.)
 */
import { expect } from 'chai';
import hre from 'hardhat';

describe('CertificateRegistry (LOCKED)', function () {
  async function deployFixture() {
    const [admin, attacker, auditor] = await hre.ethers.getSigners();
    const Registry = await hre.ethers.getContractFactory('CertificateRegistry');
    const registry = await Registry.deploy();
    await registry.waitForDeployment();
    return { registry, admin, attacker, auditor };
  }

  const sampleHashA = hre.ethers.sha256(hre.ethers.toUtf8Bytes('CRYPT-2026-001|Maya Chen|Cyber Foundations|2026-04-12'));
  const sampleHashB = hre.ethers.sha256(hre.ethers.toUtf8Bytes('CRYPT-2026-002|Arjun Nair|Smart Contract Lab|2026-04-12'));
  const tamperedHash = hre.ethers.sha256(hre.ethers.toUtf8Bytes('CRYPT-2026-001|Maya Chen|Principal Engineer|2026-04-12'));

  it('sets deployer as admin with zero genesis latestHash', async function () {
    const { registry, admin } = await deployFixture();
    expect(await registry.admin()).to.equal(admin.address);
    expect(await registry.latestHash()).to.equal(hre.ethers.ZeroHash);
    expect(await registry.getCertificateCount()).to.equal(0n);
  });

  it('allows admin to issue and chain certificates', async function () {
    const { registry, admin } = await deployFixture();

    await expect(registry.connect(admin).issueCertificate('CRYPT-2026-001', sampleHashA))
      .to.emit(registry, 'CertificateIssued');

    const cert1 = await registry.getCertificate('CRYPT-2026-001');
    expect(cert1.previousHash).to.equal(hre.ethers.ZeroHash);
    expect(cert1.recordHash).to.equal(sampleHashA);
    expect(cert1.blockIndex).to.equal(1n);

    await registry.connect(admin).issueCertificate('CRYPT-2026-002', sampleHashB);
    const cert2 = await registry.getCertificate('CRYPT-2026-002');
    expect(cert2.previousHash).to.equal(sampleHashA);
    expect(cert2.blockIndex).to.equal(2n);
  });

  it('returns VERIFIED, HASH_MISMATCH, NOT_FOUND, and REVOKED accurately', async function () {
    const { registry, admin } = await deployFixture();
    await registry.connect(admin).issueCertificate('CRYPT-2026-001', sampleHashA);

    const [ok] = await registry.verifyCertificate('CRYPT-2026-001', sampleHashA);
    expect(ok).to.equal('VERIFIED');

    const [mismatch] = await registry.verifyCertificate('CRYPT-2026-001', tamperedHash);
    expect(mismatch).to.equal('HASH_MISMATCH');

    const [missing] = await registry.verifyCertificate('CRYPT-9999-999', sampleHashA);
    expect(missing).to.equal('NOT_FOUND');

    await registry.connect(admin).revokeCertificate('CRYPT-2026-001', 'Workshop demo revocation');
    const [revoked] = await registry.verifyCertificate('CRYPT-2026-001', sampleHashA);
    expect(revoked).to.equal('REVOKED');
  });

  it('blocks unauthorized issuance and revocation', async function () {
    const { registry, admin, attacker } = await deployFixture();

    await expect(
      registry.connect(attacker).issueCertificate('CRYPT-FAKE-001', sampleHashA)
    ).to.be.revertedWith('AccessControl: caller is not the admin');

    await registry.connect(admin).issueCertificate('CRYPT-2026-001', sampleHashA);

    await expect(
      registry.connect(attacker).revokeCertificate('CRYPT-2026-001', 'Malicious revoke')
    ).to.be.revertedWith('AccessControl: caller is not the admin');
  });

  it('rejects duplicate IDs, empty IDs, empty hashes, and double revocation', async function () {
    const { registry, admin } = await deployFixture();
    await registry.connect(admin).issueCertificate('CRYPT-2026-001', sampleHashA);

    await expect(
      registry.connect(admin).issueCertificate('CRYPT-2026-001', sampleHashB)
    ).to.be.revertedWith('CertificateRegistry: certId already exists');

    await expect(
      registry.connect(admin).issueCertificate('', sampleHashB)
    ).to.be.revertedWith('CertificateRegistry: empty certId');

    await expect(
      registry.connect(admin).issueCertificate('CRYPT-2026-003', hre.ethers.ZeroHash)
    ).to.be.revertedWith('CertificateRegistry: empty hash');

    await registry.connect(admin).revokeCertificate('CRYPT-2026-001', 'Issued in error');
    await expect(
      registry.connect(admin).revokeCertificate('CRYPT-2026-001', 'Second revoke')
    ).to.be.revertedWith('CertificateRegistry: already revoked');
  });

  it('allows admin role transfer and enforces new admin', async function () {
    const { registry, admin, auditor } = await deployFixture();
    await registry.connect(admin).transferAdmin(auditor.address);
    expect(await registry.admin()).to.equal(auditor.address);

    await expect(
      registry.connect(admin).issueCertificate('CRYPT-2026-009', sampleHashA)
    ).to.be.revertedWith('AccessControl: caller is not the admin');

    await registry.connect(auditor).issueCertificate('CRYPT-2026-009', sampleHashA);
    expect(await registry.getCertificateCount()).to.equal(1n);
  });
});

describe('VulnerableCertificateRegistry (BREAK — teaching only)', function () {
  it('demonstrates unauthorized issuance and revocation without access control', async function () {
    const [, attacker] = await hre.ethers.getSigners();
    const Vuln = await hre.ethers.getContractFactory('VulnerableCertificateRegistry');
    const vuln = await Vuln.deploy();
    await vuln.waitForDeployment();

    const fakeHash = hre.ethers.sha256(hre.ethers.toUtf8Bytes('forged'));
    await vuln.connect(attacker).issueCertificate('FORGED-1', fakeHash);
    const rec = await vuln.records('FORGED-1');
    expect(rec.issuedBy).to.equal(attacker.address);

    await vuln.connect(attacker).revokeCertificate('FORGED-1');
    const afterRevoke = await vuln.records('FORGED-1');
    expect(afterRevoke.revoked).to.equal(true);
  });
});
