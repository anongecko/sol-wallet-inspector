import React, { useState, useMemo } from 'react';
import { Copy, Star, ChevronUp, ChevronDown, Check, Eye, EyeOff } from 'lucide-react';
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
    <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
      <div className="p-4 border-b border-gray-800 flex items-center justify-between">
        <input
          type="text"
          placeholder="Search wallets..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="px-3 py-2 bg-gray-800 border border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />

        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowPrivateKeys(!showPrivateKeys)}
            className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded-md transition-colors flex items-center gap-2 text-sm"
          >
            {showPrivateKeys ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPrivateKeys ? 'Hide' : 'Show'} Private Keys
          </button>

          <span className="text-sm text-gray-400">
            {filteredAndSortedWallets.length} wallets found
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-800 text-xs uppercase text-gray-400">
            <tr>
              <th className="px-3 py-3 text-left">
                <input
                  type="checkbox"
                  checked={
                    selectedWallets.length === filteredAndSortedWallets.length &&
                    filteredAndSortedWallets.length > 0
                  }
                  onChange={handleSelectAll}
                  className="rounded border-gray-600 bg-gray-700 focus:ring-blue-500"
                />
              </th>
              <th className="px-3 py-3 text-left">
                <button onClick={() => handleToggleStar()} className="hover:text-gray-200">
                  ⭐
                </button>
              </th>
              <th
                className="px-3 py-3 text-left cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('derivationPath')}
              >
                <div className="flex items-center gap-1">
                  Path <SortIcon field="derivationPath" />
                </div>
              </th>
              <th className="px-3 py-3 text-left">Address</th>
              <th className="px-3 py-3 text-left">Private Key</th>
              <th
                className="px-3 py-3 text-right cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('balance')}
              >
                <div className="flex items-center justify-end gap-1">
                  SOL <SortIcon field="balance" />
                </div>
              </th>
              <th
                className="px-3 py-3 text-right cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('nfts')}
              >
                <div className="flex items-center justify-end gap-1">
                  NFTs <SortIcon field="nfts" />
                </div>
              </th>
              <th
                className="px-3 py-3 text-right cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('cNfts')}
              >
                <div className="flex items-center justify-end gap-1">
                  cNFTs <SortIcon field="cNfts" />
                </div>
              </th>
              <th
                className="px-3 py-3 text-right cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('splTokens')}
              >
                <div className="flex items-center justify-end gap-1">
                  Tokens <SortIcon field="splTokens" />
                </div>
              </th>
              <th
                className="px-3 py-3 text-right cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('vacantRent')}
              >
                <div className="flex items-center justify-end gap-1">
                  Vacant <SortIcon field="vacantRent" />
                </div>
              </th>
              <th
                className="px-3 py-3 text-right cursor-pointer hover:text-gray-200"
                onClick={() => handleSort('transactions')}
              >
                <div className="flex items-center justify-end gap-1">
                  TXs <SortIcon field="transactions" />
                </div>
              </th>
              <th className="px-3 py-3 text-left">Label</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            {paginatedWallets.map((wallet) => (
              <tr key={wallet.address} className="hover:bg-gray-800/50 text-sm">
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selectedWallets.includes(wallet.address)}
                    onChange={() => handleSelectWallet(wallet.address)}
                    className="rounded border-gray-600 bg-gray-700 focus:ring-blue-500"
                  />
                </td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => handleToggleStar(wallet.address)}
                    className={`transition-colors ${wallet.starred ? 'text-yellow-400' : 'text-gray-600 hover:text-gray-400'}`}
                  >
                    <Star className="w-4 h-4" fill={wallet.starred ? 'currentColor' : 'none'} />
                  </button>
                </td>
                <td className="px-3 py-2 font-mono text-xs">{wallet.derivationPath}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">
                      {wallet.address.slice(0, 8)}...{wallet.address.slice(-6)}
                    </span>
                    <button
                      onClick={() => handleCopy(wallet.address, `addr-${wallet.address}`)}
                      className="text-gray-400 hover:text-gray-200"
                    >
                      {copiedField === `addr-${wallet.address}` ? (
                        <Check className="w-3 h-3 text-green-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">
                      {showPrivateKeys
                        ? `${wallet.privateKey.slice(0, 8)}...${wallet.privateKey.slice(-6)}`
                        : '••••••••••••'}
                    </span>
                    <button
                      onClick={() => handleCopy(wallet.privateKey, `key-${wallet.address}`)}
                      className="text-gray-400 hover:text-gray-200"
                    >
                      {copiedField === `key-${wallet.address}` ? (
                        <Check className="w-3 h-3 text-green-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>
                </td>
                <td className="px-3 py-2 text-right font-mono">{wallet.balance.toFixed(6)}</td>
                <td className="px-3 py-2 text-right">{wallet.nfts}</td>
                <td className="px-3 py-2 text-right">{wallet.cNfts}</td>
                <td className="px-3 py-2 text-right">{wallet.splTokens}</td>
                <td className="px-3 py-2 text-right">
                  {wallet.vacantAccounts?.length || 0}
                  {wallet.vacantRent > 0 && (
                    <span className="text-xs text-green-400 ml-1">
                      ({wallet.vacantRent.toFixed(4)})
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-right">{wallet.transactions}</td>
                <td className="px-3 py-2">
                  <input
                    type="text"
                    value={wallet.label || ''}
                    onChange={(e) => handleLabelChange(wallet.address, e.target.value)}
                    placeholder="Add label..."
                    className="px-2 py-1 bg-gray-800 border border-gray-700 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 w-24"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="p-4 border-t border-gray-800 flex items-center justify-between">
          <div className="text-sm text-gray-400">
            Page {currentPage} of {totalPages}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-900 disabled:cursor-not-allowed rounded-md transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-900 disabled:cursor-not-allowed rounded-md transition-colors"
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
