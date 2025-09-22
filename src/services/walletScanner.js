import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { deriveWallet, generateDerivationPaths } from '../utils/derivation';
import rpcManager from './rpcManager';
import bs58 from 'bs58';

class WalletScanner {
  constructor() {
    this.scanProgress = 0;
    this.totalToScan = 0;
    this.isScanning = false;
    this.abortController = null;
  }

  async scanWallets(mnemonics, options = {}) {
    const {
      maxAccounts = 20,
      maxChange = 2,
      onProgress = () => {},
      onWalletFound = () => {},
    } = options;

    this.isScanning = true;
    this.abortController = new AbortController();
    const results = [];

    try {
      const paths = generateDerivationPaths(maxAccounts, maxChange);
      this.totalToScan = mnemonics.length * paths.length;
      this.scanProgress = 0;

      for (const mnemonic of mnemonics) {
        if (this.abortController.signal.aborted) break;

        const mnemonicResults = [];
        const batchSize = 10;

        for (let i = 0; i < paths.length; i += batchSize) {
          if (this.abortController.signal.aborted) break;

          const pathBatch = paths.slice(i, i + batchSize);
          const batchPromises = pathBatch.map((path) =>
            this.scanSingleWallet(mnemonic, path).catch((err) => {
              console.error(`Error scanning ${path}:`, err);
              return null;
            })
          );

          const batchResults = await Promise.all(batchPromises);

          for (const result of batchResults) {
            if (result) {
              mnemonicResults.push(result);
              onWalletFound(result);
            }
          }

          this.scanProgress += batchSize;
          onProgress({
            current: this.scanProgress,
            total: this.totalToScan,
            percentage: Math.round((this.scanProgress / this.totalToScan) * 100),
          });

          await this.delay(100);
        }

        const activeWallets = mnemonicResults.filter(
          (w) =>
            w.balance > 0 ||
            w.nfts > 0 ||
            w.cNfts > 0 ||
            w.vacantAccounts.length > 0 ||
            w.splTokens > 0 ||
            w.transactions > 0
        );

        results.push(...activeWallets);
      }

      this.isScanning = false;
      return results;
    } catch (error) {
      this.isScanning = false;
      throw error;
    }
  }

  async scanSingleWallet(mnemonic, derivationPath) {
    try {
      const wallet = deriveWallet(mnemonic, derivationPath);
      const pubkey = wallet.publicKey;

      const [balance, tokenAccounts, nftCount, cNftCount, vacantAccounts, txCount] =
        await Promise.all([
          rpcManager.getBalance(pubkey).catch(() => 0),
          rpcManager.getTokenAccounts(pubkey).catch(() => ({ value: [] })),
          rpcManager
            .getNFTAccounts(pubkey)
            .then((a) => a.length)
            .catch(() => 0),
          rpcManager.getCompressedNFTs(pubkey).catch(() => 0),
          rpcManager.getVacantAccounts(pubkey).catch(() => []),
          this.getTransactionCount(pubkey).catch(() => 0),
        ]);

      const splTokenCount = tokenAccounts.value.filter((acc) => {
        const data = acc.account.data.parsed.info;
        return data.tokenAmount.uiAmount > 0;
      }).length;

      return {
        mnemonic,
        derivationPath,
        address: pubkey.toString(),
        privateKey: bs58.encode(wallet.secretKey),
        balance: balance / LAMPORTS_PER_SOL,
        nfts: nftCount,
        cNfts: cNftCount,
        vacantAccounts,
        vacantRent: vacantAccounts.reduce((sum, acc) => sum + acc.lamports, 0) / LAMPORTS_PER_SOL,
        splTokens: splTokenCount,
        transactions: txCount,
        label: '',
        starred: false,
        scannedAt: Date.now(),
      };
    } catch (error) {
      console.error(`Error scanning wallet ${derivationPath}:`, error);
      return null;
    }
  }

  async getTransactionCount(pubkey) {
    try {
      const conn = rpcManager.getConnection('quicknode');
      const signatures = await conn.getSignaturesForAddress(pubkey, { limit: 1000 });

      if (signatures.length === 1000) {
        const totalSigs = await this.getTotalTransactionCount(pubkey, signatures[999].signature);
        return totalSigs;
      }

      return signatures.length;
    } catch (error) {
      console.error('Error getting transaction count:', error);
      return 0;
    }
  }

  async getTotalTransactionCount(pubkey, before, count = 0) {
    try {
      const conn = rpcManager.getConnection('quicknode');
      const signatures = await conn.getSignaturesForAddress(pubkey, {
        limit: 1000,
        before,
      });

      count += signatures.length;

      if (signatures.length === 1000 && count < 10000) {
        return await this.getTotalTransactionCount(pubkey, signatures[999].signature, count);
      }

      return count;
    } catch (error) {
      return count;
    }
  }

  stopScan() {
    if (this.abortController) {
      this.abortController.abort();
    }
    this.isScanning = false;
  }

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export default new WalletScanner();
