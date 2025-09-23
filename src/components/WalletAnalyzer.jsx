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
    <div className="min-h-screen bg-primary">
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        {/* Header */}
        <header className="mb-8 text-center">
          <h1 className="text-5xl font-bold mb-4 text-gradient">Solana Wallet Analyzer</h1>
          <p className="text-lg text-secondary">
            Analyze and manage all wallets from your seed phrases
          </p>
        </header>

        {/* RPC Settings Modal */}
        {showSettings && (
          <div className="mb-8 card p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center gap-3">
              <Settings className="w-6 h-6 text-gradient" />
              RPC Endpoints Configuration
            </h3>
            <div className="text-sm text-warning mb-6 flex items-center gap-2 p-4 bg-surface rounded-xl border border-warning">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>
                Add at least 3 accounts per provider for optimal performance (9 total recommended)
              </span>
            </div>

            <div className="space-y-6">
              {['helius', 'quicknode', 'alchemy'].map((provider) => (
                <div key={provider} className="space-y-3">
                  <label className="block text-base font-medium text-primary capitalize">
                    {provider} API Keys
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      placeholder={provider === 'quicknode' ? 'Full endpoint URL' : 'API Key'}
                      className="input flex-1"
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
                      className="btn btn-primary px-6"
                    >
                      Add
                    </button>
                  </div>
                  <div className="text-sm text-muted">
                    Current:{' '}
                    <span className="text-success font-medium">
                      {rpcManager.getEndpointStats()[provider]} endpoints
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <button onClick={() => setShowSettings(false)} className="mt-6 btn btn-success px-8">
              Close Settings
            </button>
          </div>
        )}

        {/* Seed Phrase Input */}
        <SeedPhraseInput onScan={handleScan} disabled={isScanning} />

        {/* Scanning Progress */}
        {isScanning && (
          <div className="mb-8 card p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-base font-medium text-primary">Scanning wallets...</span>
              <span className="text-base font-semibold text-gradient">{scanProgress}%</span>
            </div>
            <div className="progress">
              <div className="progress-bar" style={{ width: `${scanProgress}%` }} />
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="mb-8 flex gap-4 flex-wrap">
          <button onClick={() => setShowSettings(!showSettings)} className="btn btn-secondary">
            <Settings className="w-4 h-4" />
            RPC Settings
          </button>

          <button
            onClick={handleRescan}
            disabled={isScanning || wallets.length === 0}
            className="btn btn-secondary"
          >
            <RefreshCw className="w-4 h-4" />
            Force Rescan
          </button>

          <button
            onClick={handleExport}
            disabled={wallets.length === 0}
            className="btn btn-success"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>

          <button
            onClick={() => setShowAccountCloser(true)}
            disabled={selectedWallets.length === 0}
            className="btn btn-warning"
          >
            <Zap className="w-4 h-4" />
            Close Vacant Accounts ({selectedWallets.length})
          </button>
        </div>

        {/* Wallet Table */}
        <WalletTable
          wallets={wallets}
          onUpdateWallet={handleUpdateWallet}
          selectedWallets={selectedWallets}
          onSelectionChange={setSelectedWallets}
        />

        {/* Account Closer Modal */}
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
