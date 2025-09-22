import { Connection, PublicKey } from '@solana/web3.js';

class RPCManager {
  constructor() {
    this.endpoints = {
      helius: [],
      quicknode: [],
      alchemy: [],
    };
    this.currentIndex = {
      helius: 0,
      quicknode: 0,
      alchemy: 0,
    };
    this.requestCounts = new Map();
    this.lastReset = Date.now();
    this.loadEndpoints();
  }

  loadEndpoints() {
    const stored = localStorage.getItem('rpc_endpoints');
    if (stored) {
      const parsed = JSON.parse(stored);
      this.endpoints = parsed.endpoints || this.endpoints;
    }
  }

  saveEndpoints() {
    localStorage.setItem(
      'rpc_endpoints',
      JSON.stringify({
        endpoints: this.endpoints,
        updated: Date.now(),
      })
    );
  }

  addEndpoint(provider, url, apiKey) {
    const endpoint =
      provider === 'helius'
        ? `https://mainnet.helius-rpc.com/?api-key=${apiKey}`
        : provider === 'quicknode'
          ? url
          : `https://solana-mainnet.g.alchemy.com/v2/${apiKey}`;

    if (!this.endpoints[provider].includes(endpoint)) {
      this.endpoints[provider].push(endpoint);
      this.saveEndpoints();
    }
  }

  removeEndpoint(provider, index) {
    this.endpoints[provider].splice(index, 1);
    this.saveEndpoints();
  }

  resetRateLimits() {
    const now = Date.now();
    if (now - this.lastReset > 10000) {
      this.requestCounts.clear();
      this.lastReset = now;
    }
  }

  getConnection(preferredProvider = null) {
    this.resetRateLimits();

    const providers = preferredProvider ? [preferredProvider] : ['quicknode', 'helius', 'alchemy'];

    for (const provider of providers) {
      const endpoints = this.endpoints[provider];
      if (endpoints.length === 0) continue;

      const maxReqPerSec = provider === 'quicknode' ? 15 : provider === 'helius' ? 10 : 16;

      for (let i = 0; i < endpoints.length; i++) {
        const idx = (this.currentIndex[provider] + i) % endpoints.length;
        const endpoint = endpoints[idx];
        const key = `${provider}-${idx}`;
        const count = this.requestCounts.get(key) || 0;

        if (count < maxReqPerSec) {
          this.requestCounts.set(key, count + 1);
          this.currentIndex[provider] = (idx + 1) % endpoints.length;
          return new Connection(endpoint, 'confirmed');
        }
      }
    }

    return new Connection('https://api.mainnet-beta.solana.com', 'confirmed');
  }

  async getBalance(pubkey) {
    const conn = this.getConnection('quicknode');
    return await conn.getBalance(pubkey);
  }

  async getTokenAccounts(pubkey) {
    const conn = this.getConnection('quicknode');
    return await conn.getParsedTokenAccountsByOwner(pubkey, {
      programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
    });
  }

  async getSignatureCount(pubkey) {
    const conn = this.getConnection('alchemy');
    const signatures = await conn.getSignaturesForAddress(pubkey, { limit: 1 });
    if (signatures.length === 0) return 0;

    const confirmedSig = await conn.getSignatureStatus(signatures[0].signature);
    return confirmedSig?.value?.slot || 0;
  }

  async getNFTAccounts(pubkey) {
    const conn = this.getConnection('helius');
    try {
      const accounts = await conn.getParsedTokenAccountsByOwner(pubkey, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      });

      const nftAccounts = [];
      for (const account of accounts.value) {
        const data = account.account.data.parsed.info;
        if (data.tokenAmount.decimals === 0 && data.tokenAmount.uiAmount === 1) {
          nftAccounts.push(account);
        }
      }
      return nftAccounts;
    } catch (e) {
      console.error('Error fetching NFTs:', e);
      return [];
    }
  }

  async getCompressedNFTs(pubkey) {
    const endpoints = this.endpoints.helius;
    if (endpoints.length === 0) return 0;

    const endpoint = endpoints[this.currentIndex.helius % endpoints.length];
    const apiKey = endpoint.split('api-key=')[1];

    try {
      const response = await fetch(
        `https://api.helius.xyz/v0/addresses/${pubkey.toString()}/balances?api-key=${apiKey}`
      );
      const data = await response.json();
      return data.nativeBalance?.nfts?.compressed || 0;
    } catch (e) {
      console.error('Error fetching compressed NFTs:', e);
      return 0;
    }
  }

  async getVacantAccounts(pubkey) {
    const conn = this.getConnection('quicknode');
    try {
      const accounts = await conn.getParsedTokenAccountsByOwner(pubkey, {
        programId: new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'),
      });

      const vacant = [];
      for (const account of accounts.value) {
        const data = account.account.data.parsed.info;
        if (data.tokenAmount.uiAmount === 0) {
          vacant.push({
            pubkey: account.pubkey,
            mint: data.mint,
            lamports: account.account.lamports,
          });
        }
      }
      return vacant;
    } catch (e) {
      console.error('Error fetching vacant accounts:', e);
      return [];
    }
  }

  getEndpointStats() {
    return {
      helius: this.endpoints.helius.length,
      quicknode: this.endpoints.quicknode.length,
      alchemy: this.endpoints.alchemy.length,
      total:
        this.endpoints.helius.length +
        this.endpoints.quicknode.length +
        this.endpoints.alchemy.length,
    };
  }
}

export default new RPCManager();
