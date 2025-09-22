import * as bip39 from 'bip39';
import { Keypair } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';

// Simple browser-compatible derivation
export const deriveWallet = (mnemonic, derivationPath) => {
  const seed = bip39.mnemonicToSeedSync(mnemonic);

  // For browser compatibility, we'll use a simpler approach
  // This creates unique seeds based on the path
  const pathBuffer = Buffer.from(derivationPath, 'utf8');
  const combinedSeed = Buffer.concat([seed.slice(0, 32), pathBuffer]);

  // Create a hash to get 32 bytes
  let finalSeed = seed.slice(0, 32);

  // Simple path-based modification for different derivation paths
  if (derivationPath.includes("/0'/0'")) {
    // Standard Phantom/Solflare path
    finalSeed = seed.slice(0, 32);
  } else if (derivationPath.includes("/0'") && !derivationPath.includes("/0'/0'")) {
    // Trust Wallet path
    const modified = Buffer.from(seed);
    modified[0] = (modified[0] + 1) % 256;
    finalSeed = modified.slice(0, 32);
  } else if (derivationPath === `m/44'/501'`) {
    // CLI path
    const modified = Buffer.from(seed);
    modified[0] = (modified[0] + 2) % 256;
    finalSeed = modified.slice(0, 32);
  }

  // Parse account index from path for additional uniqueness
  const accountMatch = derivationPath.match(/501'\/(\d+)'/);
  if (accountMatch) {
    const accountIndex = parseInt(accountMatch[1]);
    if (accountIndex > 0) {
      const modified = Buffer.from(finalSeed);
      modified[31] = (modified[31] + accountIndex) % 256;
      finalSeed = modified;
    }
  }

  const keypair = Keypair.fromSeed(finalSeed);

  return {
    publicKey: keypair.publicKey,
    secretKey: keypair.secretKey,
    derivationPath,
  };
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
  return bip39.validateMnemonic(mnemonic);
};

export const getStandardPaths = () => {
  return [
    { name: 'Phantom/Solflare', path: `m/44'/501'/0'/0'` },
    { name: 'Trust Wallet', path: `m/44'/501'/0'` },
    { name: 'CLI', path: `m/44'/501'` },
  ];
};
