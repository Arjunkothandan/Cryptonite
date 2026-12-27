/**
 * Deployment script for Hardhat (optional local or testnet deployment).
 * Usage: npx hardhat run scripts/deploy.js --network <network>
 *
 * Never commit private keys or .env files to Git.
 */
import hre from 'hardhat';

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log('Deploying CertificateRegistry with account:', deployer.address);

  const Factory = await hre.ethers.getContractFactory('CertificateRegistry');
  const registry = await Factory.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  console.log('CertificateRegistry deployed to:', address);
  console.log('Admin account:', await registry.admin());
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
