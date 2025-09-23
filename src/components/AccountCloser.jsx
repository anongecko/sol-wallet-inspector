import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, Zap, CheckCircle, XCircle } from 'lucide-react';
import accountCloser from '../services/accountCloser';

const AccountCloser = ({ wallets, onClose }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [selectedAccounts, setSelectedAccounts] = useState([]);
  const [simulationData, setSimulationData] = useState(null);

  useEffect(() => {
    const allVacantAccounts = [];
    wallets.forEach((wallet) => {
      if (wallet.vacantAccounts && wallet.vacantAccounts.length > 0) {
        wallet.vacantAccounts.forEach((account) => {
          allVacantAccounts.push({
            ...account,
            walletAddress: wallet.address,
            walletData: wallet,
          });
        });
      }
    });
    setSelectedAccounts(allVacantAccounts);
    simulateClose(allVacantAccounts);
  }, [wallets]);

  const simulateClose = async (accounts) => {
    if (accounts.length === 0) return;

    const simData = {
      totalAccounts: accounts.length,
      totalReclaimable: accounts.reduce((sum, acc) => sum + acc.lamports, 0) / 1e9,
      estimatedFees: accounts.length * 0.000005,
    };
    setSimulationData(simData);
  };

  const handleClose = async () => {
    if (selectedAccounts.length === 0) return;

    setIsProcessing(true);
    setResults(null);

    try {
      const groupedByWallet = selectedAccounts.reduce((acc, account) => {
        if (!acc[account.walletAddress]) {
          acc[account.walletAddress] = {
            wallet: account.walletData,
            accounts: [],
          };
        }
        acc[account.walletAddress].accounts.push(account);
        return acc;
      }, {});

      const allResults = {
        successful: [],
        failed: [],
        totalReclaimed: 0,
      };

      for (const [address, data] of Object.entries(groupedByWallet)) {
        const result = await accountCloser.closeAccounts(data.wallet, data.accounts);
        allResults.successful.push(...result.successful);
        allResults.failed.push(...result.failed);
        allResults.totalReclaimed += result.totalReclaimed;
      }

      setResults(allResults);
    } catch (error) {
      console.error('Error closing accounts:', error);
      setResults({
        successful: [],
        failed: selectedAccounts,
        totalReclaimed: 0,
        error: error.message,
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleAccountSelection = (account) => {
    const key = `${account.walletAddress}-${account.pubkey}`;
    const isSelected = selectedAccounts.some((a) => `${a.walletAddress}-${a.pubkey}` === key);

    if (isSelected) {
      setSelectedAccounts(selectedAccounts.filter((a) => `${a.walletAddress}-${a.pubkey}` !== key));
    } else {
      setSelectedAccounts([...selectedAccounts, account]);
    }
  };

  return (
    <div className="fixed inset-0 modal-overlay flex items-center justify-center p-6 z-50">
      <div className="card-elevated max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-secondary flex items-center justify-between">
          <h2 className="text-2xl font-semibold flex items-center gap-3">
            <Zap className="w-6 h-6 text-warning" />
            Close Vacant Accounts
          </h2>
          <button
            onClick={onClose}
            className="text-muted hover:text-primary transition-colors p-2 rounded-xl hover:bg-surface"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {/* Simulation Results */}
          {simulationData && !results && (
            <div className="mb-6 card-elevated p-6">
              <h3 className="text-lg font-semibold mb-4 text-primary">Simulation Results</h3>
              <div className="grid grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-sm text-secondary mb-1">Total Accounts</div>
                  <div className="text-3xl font-bold text-primary">
                    {simulationData.totalAccounts}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-secondary mb-1">Reclaimable SOL</div>
                  <div className="text-3xl font-bold text-success glow-green">
                    {simulationData.totalReclaimable.toFixed(6)}
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-secondary mb-1">Est. Fees</div>
                  <div className="text-3xl font-bold text-warning">
                    {simulationData.estimatedFees.toFixed(6)}
                  </div>
                </div>
              </div>
              <div className="mt-4 text-center p-3 bg-surface rounded-xl border border-primary">
                <span className="text-sm text-secondary">Net gain: </span>
                <span className="text-lg font-bold text-success">
                  ~{(simulationData.totalReclaimable - simulationData.estimatedFees).toFixed(6)} SOL
                </span>
              </div>
            </div>
          )}

          {/* Results */}
          {results && (
            <div className="mb-6 card-elevated p-6">
              <h3 className="text-lg font-semibold mb-4 text-primary">Results</h3>
              <div className="space-y-4">
                {results.successful.length > 0 && (
                  <div className="flex items-center gap-3 p-4 bg-surface rounded-xl border border-success">
                    <CheckCircle className="w-5 h-5 text-success" />
                    <span className="text-success font-medium">
                      {results.successful.length} accounts closed successfully
                    </span>
                  </div>
                )}
                {results.failed.length > 0 && (
                  <div className="flex items-center gap-3 p-4 bg-surface rounded-xl border border-error">
                    <XCircle className="w-5 h-5 text-error" />
                    <span className="text-error font-medium">
                      {results.failed.length} accounts failed
                    </span>
                  </div>
                )}
                {results.totalReclaimed > 0 && (
                  <div className="text-center p-4 bg-surface rounded-xl border border-success glow-green">
                    <div className="text-sm text-secondary mb-1">Total Reclaimed</div>
                    <div className="text-2xl font-bold text-success">
                      {(results.totalReclaimed / 1e9).toFixed(6)} SOL
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Account Selection */}
          {!results && selectedAccounts.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-primary">Select accounts to close:</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto bg-surface rounded-xl p-4 border border-primary">
                {selectedAccounts.map((account, index) => (
                  <label
                    key={`${account.walletAddress}-${account.pubkey}`}
                    className="flex items-center gap-3 p-3 hover:bg-elevated rounded-xl cursor-pointer transition-colors border border-transparent hover:border-primary"
                  >
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => toggleAccountSelection(account)}
                    />
                    <span className="text-sm font-mono text-secondary">
                      {account.pubkey.toString().slice(0, 12)}...
                    </span>
                    <span className="text-xs text-muted">
                      from {account.walletAddress.slice(0, 8)}...
                    </span>
                    <span className="text-sm font-semibold text-success ml-auto">
                      {(account.lamports / 1e9).toFixed(6)} SOL
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* No accounts */}
          {selectedAccounts.length === 0 && (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔍</div>
              <div className="text-xl text-secondary mb-2">No vacant accounts found</div>
              <div className="text-sm text-muted">
                Selected wallets don't have any vacant token accounts to close
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-secondary flex items-center justify-between">
          <div className="flex items-center gap-3 text-warning">
            <AlertTriangle className="w-5 h-5" />
            <span className="text-sm font-medium">This action cannot be undone</span>
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="btn btn-secondary px-6">
              Cancel
            </button>

            {!results && (
              <button
                onClick={handleClose}
                disabled={isProcessing || selectedAccounts.length === 0}
                className="btn btn-warning px-6 glow"
              >
                {isProcessing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    Close {selectedAccounts.length} Accounts
                  </>
                )}
              </button>
            )}

            {results && (
              <button onClick={onClose} className="btn btn-success px-6">
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccountCloser;
