import { Transaction, PublicKey, Keypair } from '@solana/web3.js';
import { createCloseAccountInstruction, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import bs58 from 'bs58';
import rpcManager from './rpcManager';

class AccountCloser {
  async closeAccounts(walletData, vacantAccounts) {
    if (!walletData || vacantAccounts.length === 0) {
      throw new Error('No accounts to close');
    }

    const connection = rpcManager.getConnection('quicknode');
    const keypair = Keypair.fromSecretKey(bs58.decode(walletData.privateKey));

    const results = {
      successful: [],
      failed: [],
      totalReclaimed: 0,
    };

    const batchSize = 10;
    for (let i = 0; i < vacantAccounts.length; i += batchSize) {
      const batch = vacantAccounts.slice(i, i + batchSize);

      try {
        const transaction = new Transaction();

        for (const account of batch) {
          const instruction = createCloseAccountInstruction(
            new PublicKey(account.pubkey),
            keypair.publicKey,
            keypair.publicKey,
            [],
            TOKEN_PROGRAM_ID
          );
          transaction.add(instruction);
        }

        transaction.feePayer = keypair.publicKey;
        const { blockhash } = await connection.getLatestBlockhash('confirmed');
        transaction.recentBlockhash = blockhash;

        const signature = await connection.sendTransaction(transaction, [keypair], {
          skipPreflight: false,
          preflightCommitment: 'confirmed',
        });

        await connection.confirmTransaction(signature, 'confirmed');

        const reclaimedSol = batch.reduce((sum, acc) => sum + acc.lamports, 0);
        results.successful.push(
          ...batch.map((acc) => ({
            ...acc,
            signature,
            reclaimed: acc.lamports,
          }))
        );
        results.totalReclaimed += reclaimedSol;
      } catch (error) {
        console.error('Error closing batch:', error);
        results.failed.push(
          ...batch.map((acc) => ({
            ...acc,
            error: error.message,
          }))
        );
      }
    }

    return results;
  }

  async simulateClose(walletData, vacantAccounts) {
    if (!vacantAccounts || vacantAccounts.length === 0) {
      return { totalAccounts: 0, totalReclaimable: 0 };
    }

    const totalReclaimable = vacantAccounts.reduce((sum, acc) => sum + acc.lamports, 0);

    return {
      totalAccounts: vacantAccounts.length,
      totalReclaimable: totalReclaimable / 1e9,
      estimatedFees: vacantAccounts.length * 0.000005,
    };
  }
}

export default new AccountCloser();
