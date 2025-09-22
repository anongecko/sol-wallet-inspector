const STORAGE_KEY = 'solana_wallet_analyzer';

export const saveWallets = (wallets) => {
  try {
    const data = {
      wallets,
      updatedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error('Error saving wallets:', error);
    return false;
  }
};

export const loadWallets = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return [];

    const data = JSON.parse(stored);
    return data.wallets || [];
  } catch (error) {
    console.error('Error loading wallets:', error);
    return [];
  }
};

export const updateWallet = (address, updates) => {
  const wallets = loadWallets();
  const index = wallets.findIndex((w) => w.address === address);

  if (index !== -1) {
    wallets[index] = { ...wallets[index], ...updates };
    saveWallets(wallets);
    return true;
  }

  return false;
};

export const deleteWallet = (address) => {
  const wallets = loadWallets();
  const filtered = wallets.filter((w) => w.address !== address);
  saveWallets(filtered);
  return filtered;
};

export const exportToCSV = (wallets) => {
  const headers = [
    'Derivation Path',
    'Address',
    'Private Key',
    'SOL Balance',
    'NFTs',
    'Compressed NFTs',
    'SPL Tokens',
    'Vacant Accounts',
    'Reclaimable SOL',
    'Total Transactions',
    'Label',
    'Starred',
  ];

  const rows = wallets.map((w) => [
    w.derivationPath,
    w.address,
    w.privateKey,
    w.balance,
    w.nfts,
    w.cNfts,
    w.splTokens,
    w.vacantAccounts?.length || 0,
    w.vacantRent || 0,
    w.transactions,
    w.label || '',
    w.starred ? 'Yes' : 'No',
  ]);

  const csvContent = [
    headers.join(','),
    ...rows.map((row) =>
      row
        .map((cell) => (typeof cell === 'string' && cell.includes(',') ? `"${cell}"` : cell))
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `solana_wallets_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const clearAllData = () => {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('rpc_endpoints');
};
