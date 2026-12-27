/**
 * Optional MetaMask / ethers.js helper for live contract interaction (Phase 6).
 * Simulation mode works with zero wallet — this is strictly opt-in.
 */
import { BrowserProvider, Contract } from 'ethers';
import { CERTIFICATE_REGISTRY_ABI } from './contractAbi.js';

export function hasMetaMask() {
  return typeof window !== 'undefined' && Boolean(window.ethereum);
}

export async function connectWallet() {
  if (!hasMetaMask()) {
    throw new Error('MetaMask extension not detected. You can use Simulation Mode with no wallet needed.');
  }
  const provider = new BrowserProvider(window.ethereum);
  const accounts = await provider.send('eth_requestAccounts', []);
  const network = await provider.getNetwork();
  const signer = await provider.getSigner();
  return {
    provider,
    signer,
    address: accounts[0],
    chainId: network.chainId.toString(),
    networkName: network.name
  };
}

export function getContractInstance(address, signerOrProvider) {
  return new Contract(address, CERTIFICATE_REGISTRY_ABI, signerOrProvider);
}
