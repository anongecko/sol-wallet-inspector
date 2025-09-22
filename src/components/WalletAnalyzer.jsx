import React, { useState, useEffect } from 'react';
import { AlertCircle, Search, RefreshCw, Download, Settings, Zap } from 'lucide-react';
import SeedPhraseInput from './SeedPhraseInput';
import WalletTable from './WalletTable';
import AccountCloser from './AccountCloser';
import walletScanner from '../services/walletScanner';
import rpcManager from '../services/rpcManager';
import { loadWallets, saveWallets, exportToCSV, updateWallet } from '../utils/storage';

const WalletAnalyzer = () => {
  const [wallets, setWallets] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [rpcEndpoints, setRpcEndpoints] = useState({
    helius: [],
    quicknode: [],
    alchemy: [],
  });
  const [selectedWallets, setSelectedWallets] = useState([]);
  const [showAccountCloser, setShowAccountCloser] = useState(false);

  useEffect(() => {
    const loaded = loadWallets();
    setWallets(loaded);

    const stats = rpcManager.getEndpointStats();
    if (stats.total === 0) {
      setShowSettings(true);
    }
  }, []);

  const handleScan = async (mnemonics) => {
    setIsScanning(true);
    setScanProgress(0);

    try {
      const results = await walletScanner.scanWallets(mnemonics, {
        maxAccounts: 20,
        maxChange: 2,
        onProgress: (progress) => {
          setScanProgress(progress.percentage);
        },
        onWalletFound: (wallet) => {
          setWallets((prev) => {
            const existing = prev.findIndex((w) => w.address === wallet.address);
            if (existing !== -1) {
              const updated = [...prev];
              updated[existing] = { ...updated[existing], ...wallet };
              return updated;
            }
            return [...prev, wallet];
          });
        },
      });

      saveWallets(results);
      setWallets(results);
    } catch (error) {
      console.error('Scan error:', error);
      alert('Error scanning wallets: ' + error.message);
    } finally {
      setIsScanning(false);
      setScanProgress(0);
    }
  };

  const handleRescan = async () => {
    if (wallets.length === 0) return;

    const mnemonics = [...new Set(wallets.map((w) => w.mnemonic))];
    await handleScan(mnemonics);
  };

  const handleAddEndpoint = (provider, url, apiKey) => {
    rpcManager.addEndpoint(provider, url, apiKey);
    const stats = rpcManager.getEndpointStats();
    setRpcEndpoints({
      helius: Array(stats.helius).fill(''),
      quicknode: Array(stats.quicknode).fill(''),
      alchemy: Array(stats.alchemy).fill(''),
    });
  };

  const handleUpdateWallet = (address, updates) => {
    updateWallet(address, updates);
    setWallets((prev) => prev.map((w) => (w.address === address ? { ...w, ...updates } : w)));
  };

  const handleExport = () => {
    exportToCSV(wallets);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Solana Wallet Analyzer
          </h1>
          <p className="text-gray-400">Analyze and manage all wallets from your seed phrases</p>
        </header>

        {showSettings && (
          <div className="mb-8 p-6 bg-gray-900 rounded-lg border border-gray-800">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              RPC Endpoints Configuration
            </h3>
            <div className="text-sm text-yellow-400 mb-4 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              Add at least 3 accounts per provider for optimal performance (9 total recommended)
            </div>

            <div className="space-y-4">
              {['helius', 'quicknode', 'alchemy'].map((provider) => (
                <div key={provider} className="space-y-2">
                  <label className="block text-sm font-medium capitalize">
                    {provider} API Keys
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder={provider === 'quicknode' ? 'Full endpoint URL' : 'API Key'}
                      className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleAddEndpoint(provider, e.target.value, e.target.value);
                          e.target.value = '';
                        }
                      }}
                    />
                    <button
                      onClick={(e) => {
                        const input = e.target.previousSibling;
                        handleAddEndpoint(provider, input.value, input.value);
                        input.value = '';
                      }}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
                    >
                      Add
                    </button>
                  </div>
                  <div className="text-xs text-gray-500">
                    Current: {rpcManager.getEndpointStats()[provider]} endpoints
                  </div>
                </div>
              ))}
            </div>

            <button
              onClick={() => setShowSettings(false)}
              className="mt-4 px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md transition-colors"
            >
              Close Settings
            </button>
          </div>
        )}

        <SeedPhraseInput onScan={handleScan} disabled={isScanning} />

        {isScanning && (
          <div className="mb-8 p-4 bg-gray-900 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm">Scanning wallets...</span>
              <span className="text-sm">{scanProgress}%</span>
            </div>
            <div className="w-full bg-gray-800 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${scanProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="mb-6 flex gap-4 flex-wrap">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-md transition-colors flex items-center gap-2"
          >
            <Settings className="w-4 h-4" />
            RPC Settings
          </button>

          <button
            onClick={handleRescan}
            disabled={isScanning || wallets.length === 0}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-md transition-colors flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Force Rescan
          </button>

          <button
            onClick={handleExport}
            disabled={wallets.length === 0}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-md transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            onClick={() => setShowAccountCloser(true)}
            disabled={selectedWallets.length === 0}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-md transition-colors flex items-center gap-2"
          >
            <Zap className="w-4 h-4" />
            Close Vacant Accounts ({selectedWallets.length})
          </button>
        </div>

        <WalletTable
          wallets={wallets}
          onUpdateWallet={handleUpdateWallet}
          selectedWallets={selectedWallets}
          onSelectionChange={setSelectedWallets}
        />

        {showAccountCloser && (
          <AccountCloser
            wallets={wallets.filter((w) => selectedWallets.includes(w.address))}
            onClose={() => {
              setShowAccountCloser(false);
              setSelectedWallets([]);
              handleRescan();
            }}
          />
        )}
      </div>
    </div>
  );
};

export default WalletAnalyzer;
