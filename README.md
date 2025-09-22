# Solana Wallet Analyzer
 (Edited to become a vite project)
A comprehensive tool for analyzing and managing multiple Solana wallets from seed phrases. Scan hundreds of derivation paths to find all associated wallets, view balances, NFTs, vacant accounts, and reclaim SOL from unused token accounts.

## Features

- **Multi-Seed Support**: Analyze up to 10 seed phrases simultaneously
- **Comprehensive Scanning**: Scans standard derivation paths for Phantom, Solflare, Trust Wallet, Ledger, and CLI wallets
- **Detailed Wallet Information**:
  - SOL balance
  - NFT count (regular and compressed)
  - SPL token holdings
  - Vacant accounts with reclaimable rent
  - Total transaction count
- **Account Management**:
  - Close vacant token accounts to reclaim SOL
  - Label and star wallets for organization
  - Export all data to CSV
- **Advanced Search**: Fuzzy search, filtering, and sorting capabilities
- **Multi-RPC Support**: Rotate between Helius, QuickNode, and Alchemy for optimal performance

## Setup Instructions

### Prerequisites

- Node.js 16+ and npm installed
- At least 3 RPC endpoints (recommended: 3 from each provider for 9 total)

### Get RPC Endpoints (Free Tiers)

1. **Helius** (3 accounts recommended):
   - Go to https://dev.helius.xyz/
   - Sign up for free account
   - Get your API key from dashboard
   - Repeat with different emails for 3 accounts

2. **QuickNode** (3 accounts recommended):
   - Go to https://www.quicknode.com/
   - Sign up for free account
   - Create a Solana Mainnet endpoint
   - Copy the full HTTP endpoint URL
   - Repeat with different emails for 3 accounts

3. **Alchemy** (3 accounts recommended):
   - Go to https://www.alchemy.com/
   - Sign up for free account
   - Create a Solana app
   - Get your API key
   - Repeat with different emails for 3 accounts

### Installation

```bash
# Clone or create the project
mkdir solana-wallet-analyzer
cd solana-wallet-analyzer

# Initialize package.json
npm init -y

# Copy all the provided source files to their respective locations

# Install dependencies
npm install @solana/web3.js @solana/spl-token bip39 ed25519-hd-key tweetnacl bs58 fuse.js lucide-react react react-dom react-scripts

# Start the application
npm start
```

## Usage Guide

### 1. Initial Setup

When you first open the app, you'll be prompted to add RPC endpoints:

1. Add your Helius API keys (just the key, not the full URL)
2. Add your QuickNode endpoint URLs (full URL)
3. Add your Alchemy API keys (just the key, not the full URL)
4. Add at least 3 of each for optimal performance

### 2. Scanning Wallets

1. Enter your seed phrases (12 or 24 words)
2. Click "Scan Wallets" to begin analysis
3. The scanner will check:
   - Standard derivation paths (m/44'/501'/0'/0', etc.)
   - Up to 20 accounts with 2 change addresses each
   - All major wallet formats (Phantom, Solflare, Trust Wallet, Ledger)

### 3. Managing Results

**View Wallet Details:**
- Balance in SOL
- Number of NFTs and compressed NFTs
- SPL token count
- Vacant accounts and reclaimable rent
- Total transaction history

**Organization Features:**
- Star important wallets
- Add custom labels
- Search by address, label, or path
- Sort by any column
- Export all data to CSV

### 4. Reclaiming SOL from Vacant Accounts

1. Select wallets with vacant accounts (checkbox)
2. Click "Close Vacant Accounts"
3. Review the simulation showing:
   - Total accounts to close
   - Reclaimable SOL amount
   - Estimated transaction fees
4. Confirm to execute the transactions

### 5. Advanced Features

**Force Rescan:**
- Updates all wallet data with latest blockchain information
- Uses different RPC rotation strategy for reliability

**Export to CSV:**
- Exports all wallet data including private keys
- Useful for backup and analysis in spreadsheet software

**RPC Management:**
- Add/remove RPC endpoints as needed
- System automatically rotates between endpoints
- Monitors rate limits to avoid throttling

## Security Notes

⚠️ **IMPORTANT SECURITY INFORMATION:**

1. **Local Processing**: All seed phrases and private keys are processed locally in your browser. Nothing is sent to external servers except RPC calls to read blockchain data.

2. **Private Key Storage**: Private keys are stored in browser localStorage. Clear browser data after use on shared computers.

3. **Secure Environment**: Only use this tool on trusted, secure computers with up-to-date antivirus software.

4. **Backup**: Always maintain secure backups of your seed phrases independently of this tool.

## Performance Optimization

### RPC Rotation Strategy

The app intelligently rotates between RPC providers:
- **QuickNode**: Used for balance checks (cheapest at 1 credit)
- **Helius**: Used for NFT/cNFT queries (free DAS API)
- **Alchemy**: Used for program account queries (optimized infrastructure)

### Rate Limiting

- Automatically manages rate limits per provider
- Resets counters every 10 seconds
- Falls back to public RPC if all providers are exhausted

### Batch Processing

- Scans wallets in batches of 10
- Closes accounts in batches of 10 (transaction size limit)
- Implements delays to avoid rate limiting

## Troubleshooting

### "No RPC endpoints configured"
- Add at least one RPC endpoint in settings
- Recommended: 3 accounts per provider (9 total)

### "Scan taking too long"
- Reduce max accounts to scan (default: 20)
- Add more RPC endpoints for parallel processing
- Check internet connection

### "Failed to close accounts"
- Ensure wallet has enough SOL for transaction fees
- Try closing fewer accounts at once
- Check if accounts are actually vacant (0 balance)

### "Invalid seed phrase"
- Verify all words are from BIP39 wordlist
- Check for typos or extra spaces
- Ensure correct word count (12 or 24)

## Technical Details

### Derivation Paths Scanned

- **Standard**: `m/44'/501'/[account]'/[change]'`
- **Legacy**: `m/44'/501'/[account]'`
- **Ledger**: `m/44'/501'/[account]'/0'/0'`

### Dependencies

- `@solana/web3.js`: Solana blockchain interaction
- `@solana/spl-token`: SPL token operations
- `bip39`: Mnemonic validation and seed generation
- `ed25519-hd-key`: HD wallet derivation
- `tweetnacl`: Cryptographic operations
- `bs58`: Base58 encoding for keys
- `fuse.js`: Fuzzy search functionality
- `lucide-react`: Icon components

## Contributing

Feel free to submit issues and enhancement requests!

## License

MIT License - Use at your own risk. The authors are not responsible for any loss of funds.

## Disclaimer

This tool handles sensitive cryptographic material. Users are responsible for:
- Securing their seed phrases and private keys
- Verifying all transactions before signing
- Understanding the risks of closing token accounts
- Maintaining proper backups

**Never share your seed phrases or private keys with anyone!**
