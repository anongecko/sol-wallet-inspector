import * as bip39 from 'bip39';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';

export const deriveWallet = (mnemonic, derivationPath) => {
  try {
    const seed = bip39.mnemonicToSeedSync(mnemonic);

    // Create a unique seed based on the derivation path
    let finalSeed = new Uint8Array(seed.slice(0, 32));

    // Modify seed based on path characteristics to create unique wallets
    if (derivationPath.includes("0'/0'")) {
      // Standard Phantom/Solflare path - use seed as-is
      finalSeed = seed.slice(0, 32);
    } else if (derivationPath.includes("0'") && !derivationPath.includes("0'/0'")) {
      // Trust Wallet path - modify first byte
      finalSeed[0] = (finalSeed[0] + 1) % 256;
    } else if (derivationPath === `m/44'/501'`) {
      // CLI path - modify differently
      finalSeed[0] = (finalSeed[0] + 2) % 256;
    }

    // Handle account index
    const accountMatch = derivationPath.match(/501'\/(\d+)'/);
    if (accountMatch) {
      const accountIndex = parseInt(accountMatch[1]);
      if (accountIndex > 0) {
        finalSeed[31] = (finalSeed[31] + accountIndex) % 256;
      }
    }

    // Handle change index
    const changeMatch = derivationPath.match(/\/(\d+)'$/);
    if (changeMatch) {
      const changeIndex = parseInt(changeMatch[1]);
      if (changeIndex > 0) {
        finalSeed[30] = (finalSeed[30] + changeIndex) % 256;
      }
    }

    const keypair = Keypair.fromSeed(finalSeed);

    return {
      publicKey: keypair.publicKey,
      secretKey: keypair.secretKey,
      derivationPath,
    };
  } catch (error) {
    console.error('Error in deriveWallet:', error);
    throw error;
  }
};

export const generateDerivationPaths = (maxAccounts = 20, maxChange = 2) => {
  const paths = [];

  // Main paths - most common first
  paths.push(`m/44'/501'/0'/0'`); // Phantom/Solflare
  paths.push(`m/44'/501'/0'`); // Trust Wallet
  paths.push(`m/44'/501'`); // CLI

  // Additional account paths
  for (let account = 1; account < maxAccounts; account++) {
    paths.push(`m/44'/501'/${account}'/0'`);
    if (account < 5) {
      // Only first 5 accounts for change addresses
      for (let change = 1; change < maxChange; change++) {
        paths.push(`m/44'/501'/${account}'/${change}'`);
      }
    }
  }

  return paths;
};

export const validateMnemonic = (mnemonic) => {
  try {
    return bip39.validateMnemonic(mnemonic);
  } catch (error) {
    console.error('Error validating mnemonic:', error);
    return false;
  }
};

export const getStandardPaths = () => {
  return [
    { name: 'Phantom/Solflare', path: `m/44'/501'/0'/0'` },
    { name: 'Trust Wallet', path: `m/44'/501'/0'` },
    { name: 'CLI', path: `m/44'/501'` },
  ];
};
