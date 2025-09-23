import React, { useState, useMemo } from 'react';
import { Copy, Star, ChevronUp, ChevronDown, Check, Eye, EyeOff, Search } from 'lucide-react';
import Fuse from 'fuse.js';

const WalletTable = ({ wallets, onUpdateWallet, selectedWallets, onSelectionChange }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState('balance');
  const [sortDirection, setSortDirection] = useState('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [showPrivateKeys, setShowPrivateKeys] = useState(false);
  const [copiedField, setCopiedField] = useState(null);
  const walletsPerPage = 100;

  const fuse = useMemo(() => {
    return new Fuse(wallets, {
      keys: ['address', 'label', 'derivationPath'],
      threshold: 0.3,
    });
  }, [wallets]);

  const filteredAndSortedWallets = useMemo(() => {
    let filtered = searchTerm ? fuse.search(searchTerm).map((result) => result.item) : wallets;

    return filtered.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];

      if (sortField === 'vacantRent') {
        aVal = a.vacantRent || 0;
        bVal = b.vacantRent || 0;
      }

      if (typeof aVal === 'string') {
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }

      return sortDirection === 'asc' ? (aVal || 0) - (bVal || 0) : (bVal || 0) - (aVal || 0);
    });
  }, [wallets, searchTerm, sortField, sortDirection, fuse]);

  const paginatedWallets = useMemo(() => {
    const start = (currentPage - 1) * walletsPerPage;
    return filteredAndSortedWallets.slice(start, start + walletsPerPage);
  }, [filteredAndSortedWallets, currentPage]);

  const totalPages = Math.ceil(filteredAndSortedWallets.length / walletsPerPage);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleCopy = async (text, field) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleToggleStar = (address) => {
    const wallet = wallets.find((w) => w.address === address);
    onUpdateWallet(address, { starred: !wallet.starred });
  };

  const handleLabelChange = (address, label) => {
    onUpdateWallet(address, { label });
  };

  const handleSelectWallet = (address) => {
    if (selectedWallets.includes(address)) {
      onSelectionChange(selectedWallets.filter((a) => a !== address));
    } else {
      onSelectionChange([...selectedWallets, address]);
    }
  };

  const handleSelectAll = () => {
    if (selectedWallets.length === filteredAndSortedWallets.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(filteredAndSortedWallets.map((w) => w.address));
    }
  };

  const SortIcon = ({ field }) =>
    sortField === field ? (
      sortDirection === 'asc' ? (
        <ChevronUp className="w-4 h-4" />
      ) : (
        <ChevronDown className="w-4 h-4" />
      )
    ) : null;

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-primary flex items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search wallets..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowPrivateKeys(!showPrivateKeys)}
            className="btn btn-secondary"
          >
            {showPrivateKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPrivateKeys ? 'Hide' : 'Show'} Private Keys
          </button>

          <div className="text-sm text-secondary bg-surface px-4 py-2 rounded-xl border border-primary">
            <span className="font-medium text-success">{filteredAndSortedWallets.length}</span>{' '}
            wallets found
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr>
              <th className="w-12">
                <input
                  type="checkbox"
                  checked={
                    selectedWallets.length === filteredAndSortedWallets.length &&
                    filteredAndSortedWallets.length > 0
                  }
                  onChange={handleSelectAll}
                />
              </th>
              <th className="w-12">
                <Star className="w-4 h-4 text-warning" />
              </th>
              <th
                className="cursor-pointer hover:text-primary group"
                onClick={() => handleSort('derivationPath')}
              >
                <div className="flex items-center gap-2">
                  Path
                  <SortIcon field="derivationPath" />
                </div>
              </th>
              <th>Address</th>
              <th>Private Key</th>
              <th
                className="text-right cursor-pointer hover:text-primary"
                onClick={() => handleSort('balance')}
              >
                <div className="flex items-center justify-end gap-2">
                  SOL Balance <SortIcon field="balance" />
                </div>
              </th>
              <th
                className="text-right cursor-pointer hover:text-primary"
                onClick={() => handleSort('nfts')}
              >
                <div className="flex items-center justify-end gap-2">
                  NFTs <SortIcon field="nfts" />
                </div>
              </th>
              <th
                className="text-right cursor-pointer hover:text-primary"
                onClick={() => handleSort('cNfts')}
              >
                <div className="flex items-center justify-end gap-2">
                  cNFTs <SortIcon field="cNfts" />
                </div>
              </th>
              <th
                className="text-right cursor-pointer hover:text-primary"
                onClick={() => handleSort('splTokens')}
              >
                <div className="flex items-center justify-end gap-2">
                  Tokens <SortIcon field="splTokens" />
                </div>
              </th>
              <th
                className="text-right cursor-pointer hover:text-primary"
                onClick={() => handleSort('vacantRent')}
              >
                <div className="flex items-center justify-end gap-2">
                  Vacant <SortIcon field="vacantRent" />
                </div>
              </th>
              <th
                className="text-right cursor-pointer hover:text-primary"
                onClick={() => handleSort('transactions')}
              >
                <div className="flex items-center justify-end gap-2">
                  TXs <SortIcon field="transactions" />
                </div>
              </th>
              <th>Label</th>
            </tr>
          </thead>
          <tbody>
            {paginatedWallets.map((wallet) => (
              <tr key={wallet.address}>
                <td>
                  <input
                    type="checkbox"
                    checked={selectedWallets.includes(wallet.address)}
                    onChange={() => handleSelectWallet(wallet.address)}
                  />
                </td>
                <td>
                  <button
                    onClick={() => handleToggleStar(wallet.address)}
                    className={`transition-colors p-1 rounded-md hover:bg-surface ${
                      wallet.starred ? 'text-warning' : 'text-muted hover:text-secondary'
                    }`}
                  >
                    <Star className="w-4 h-4" fill={wallet.starred ? 'currentColor' : 'none'} />
                  </button>
                </td>
                <td className="font-mono text-xs text-secondary">{wallet.derivationPath}</td>
                <td>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-primary">
                      {wallet.address.slice(0, 8)}...{wallet.address.slice(-6)}
                    </span>
                    <button
                      onClick={() => handleCopy(wallet.address, `addr-${wallet.address}`)}
                      className="text-muted hover:text-primary transition-colors p-1 rounded-md hover:bg-surface"
                    >
                      {copiedField === `addr-${wallet.address}` ? (
                        <Check className="w-3 h-3 text-success" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm text-secondary">
                      {showPrivateKeys
                        ? `${wallet.privateKey.slice(0, 8)}...${wallet.privateKey.slice(-6)}`
                        : '••••••••••••'}
                    </span>
                    <button
                      onClick={() => handleCopy(wallet.privateKey, `key-${wallet.address}`)}
                      className="text-muted hover:text-primary transition-colors p-1 rounded-md hover:bg-surface"
                    >
                      {copiedField === `key-${wallet.address}` ? (
                        <Check className="w-3 h-3 text-success" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </td>
                <td className="text-right font-mono text-sm font-medium text-primary">
                  {wallet.balance.toFixed(6)}
                </td>
                <td className="text-right text-sm text-secondary">{wallet.nfts}</td>
                <td className="text-right text-sm text-secondary">{wallet.cNfts}</td>
                <td className="text-right text-sm text-secondary">{wallet.splTokens}</td>
                <td className="text-right text-sm">
                  <div className="text-secondary">{wallet.vacantAccounts?.length || 0}</div>
                  {wallet.vacantRent > 0 && (
                    <div className="text-xs text-success font-medium">
                      ({wallet.vacantRent.toFixed(4)} SOL)
                    </div>
                  )}
                </td>
                <td className="text-right text-sm text-secondary">{wallet.transactions}</td>
                <td>
                  <input
                    type="text"
                    value={wallet.label || ''}
                    onChange={(e) => handleLabelChange(wallet.address, e.target.value)}
                    placeholder="Add label..."
                    className="w-32 px-2 py-1 bg-surface border border-primary rounded-lg text-sm focus:outline-none focus:border-accent transition-colors"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="p-6 border-t border-primary flex items-center justify-between">
          <div className="text-sm text-secondary">
            Page <span className="font-medium text-primary">{currentPage}</span> of{' '}
            <span className="font-medium text-primary">{totalPages}</span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="btn btn-secondary px-4"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="btn btn-secondary px-4"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletTable;
