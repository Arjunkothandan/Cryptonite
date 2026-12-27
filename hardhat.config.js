/**
 * Hardhat configuration for local testing of Cryptonite Solidity contracts.
 * Optional: Install Hardhat separately if running contract tests locally:
 *   npm install --save-dev hardhat @nomicfoundation/hardhat-toolbox
 * Contracts also compile and deploy directly in Remix IDE / Remix VM with zero setup.
 */
export default {
  solidity: {
    version: '0.8.20',
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  paths: {
    sources: './contracts',
    tests: './test',
    cache: './cache',
    artifacts: './artifacts'
  }
};
