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
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 rounded-lg max-w-4xl w-full max-h-[80vh] overflow-hidden border border-gray-800">
        <div className="p-6 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Zap className="w-5 h-5 text-orange-400" />
            Close Vacant Accounts
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {simulationData && !results && (
            <div className="mb-6 p-4 bg-gray-800 rounded-lg">
              <h3 className="text-sm font-medium mb-3">Simulation Results</h3>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-400">Total Accounts:</span>
                  <div className="text-xl font-bold">{simulationData.totalAccounts}</div>
                </div>
                <div>
                  <span className="text-gray-400">Reclaimable SOL:</span>
                  <div className="text-xl font-bold text-green-400">
                    {simulationData.totalReclaimable.toFixed(6)} SOL
                  </div>
                </div>
                <div>
                  <span className="text-gray-400">Est. Fees:</span>
                  <div className="text-xl font-bold text-orange-400">
                    {simulationData.estimatedFees.toFixed(6)} SOL
                  </div>
                </div>
              </div>
              <div className="mt-3 text-xs text-gray-500">
                Net gain: ~
                {(simulationData.totalReclaimable - simulationData.estimatedFees).toFixed(6)} SOL
              </div>
            </div>
          )}

          {results && (
            <div className="mb-6 p-4 bg-gray-800 rounded-lg">
              <h3 className="text-sm font-medium mb-3">Results</h3>
              <div className="space-y-2">
                {results.successful.length > 0 && (
                  <div className="flex items-center gap-2 text-green-400">
                    <CheckCircle className="w-4 h-4" />
                    <span>{results.successful.length} accounts closed successfully</span>
                  </div>
                )}
                {results.failed.length > 0 && (
                  <div className="flex items-center gap-2 text-red-400">
                    <XCircle className="w-4 h-4" />
                    <span>{results.failed.length} accounts failed</span>
                  </div>
                )}
                {results.totalReclaimed > 0 && (
                  <div className="text-green-400 font-bold">
                    Total reclaimed: {(results.totalReclaimed / 1e9).toFixed(6)} SOL
                  </div>
                )}
              </div>
            </div>
          )}

          {!results && selectedAccounts.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium mb-2">Select accounts to close:</h3>
              <div className="space-y-1 max-h-64 overflow-y-auto bg-gray-800 rounded p-2">
                {selectedAccounts.map((account, index) => (
                  <label
                    key={`${account.walletAddress}-${account.pubkey}`}
                    className="flex items-center gap-2 p-2 hover:bg-gray-700 rounded cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={true}
                      onChange={() => toggleAccountSelection(account)}
                      className="rounded border-gray-600 bg-gray-700 focus:ring-blue-500"
                    />
                    <span className="text-xs font-mono">
                      {account.pubkey.toString().slice(0, 8)}...
                    </span>
                    <span className="text-xs text-gray-400">
                      from {account.walletAddress.slice(0, 8)}...
                    </span>
                    <span className="text-xs text-green-400 ml-auto">
                      {(account.lamports / 1e9).toFixed(6)} SOL
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {selectedAccounts.length === 0 && (
            <div className="text-center text-gray-400 py-8">
              No vacant accounts found in selected wallets
            </div>
          )}
        </div>

        <div className="p-6 border-t border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-yellow-400">
            <AlertTriangle className="w-4 h-4" />
            <span>This action cannot be undone</span>
          </div>

          <div className="flex gap-4">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-md transition-colors"
            >
              Cancel
            </button>

            {!results && (
              <button
                onClick={handleClose}
                disabled={isProcessing || selectedAccounts.length === 0}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-gray-700 disabled:cursor-not-allowed rounded-md transition-colors flex items-center gap-2"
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
              <button
                onClick={onClose}
                className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-md transition-colors"
              >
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
