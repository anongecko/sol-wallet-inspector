import React, { useState } from 'react';
import { Plus, Trash2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { validateMnemonic } from '../utils/derivation';

const SeedPhraseInput = ({ onScan, disabled }) => {
  const [phrases, setPhrases] = useState(['']);
  const [showPhrases, setShowPhrases] = useState({});
  const [errors, setErrors] = useState({});

  const handleAddPhrase = () => {
    if (phrases.length < 10) {
      setPhrases([...phrases, '']);
    }
  };

  const handleRemovePhrase = (index) => {
    setPhrases(phrases.filter((_, i) => i !== index));
    const newErrors = { ...errors };
    delete newErrors[index];
    setErrors(newErrors);
  };

  const handlePhraseChange = (index, value) => {
    const newPhrases = [...phrases];
    newPhrases[index] = value.trim();
    setPhrases(newPhrases);

    if (value.trim()) {
      const isValid = validateMnemonic(value.trim());
      setErrors({
        ...errors,
        [index]: isValid ? null : 'Invalid seed phrase',
      });
    } else {
      const newErrors = { ...errors };
      delete newErrors[index];
      setErrors(newErrors);
    }
  };

  const handleScan = () => {
    const validPhrases = phrases.filter((p) => p && validateMnemonic(p));
    if (validPhrases.length === 0) {
      alert('Please enter at least one valid seed phrase');
      return;
    }
    onScan(validPhrases);
  };

  const toggleShowPhrase = (index) => {
    setShowPhrases({
      ...showPhrases,
      [index]: !showPhrases[index],
    });
  };

  return (
    <div className="mb-8 p-6 bg-gray-900 rounded-lg border border-gray-800">
      <h2 className="text-xl font-semibold mb-4">Seed Phrases</h2>

      <div className="space-y-4">
        {phrases.map((phrase, index) => (
          <div key={index} className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-400">Phrase {index + 1}</span>
              {errors[index] && (
                <span className="text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {errors[index]}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  type={showPhrases[index] ? 'text' : 'password'}
                  value={phrase}
                  onChange={(e) => handlePhraseChange(index, e.target.value)}
                  placeholder="Enter 12 or 24 word seed phrase..."
                  className={`w-full px-3 py-2 pr-10 bg-gray-800 border ${
                    errors[index] ? 'border-red-500' : 'border-gray-700'
                  } rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  disabled={disabled}
                />
                <button
                  type="button"
                  onClick={() => toggleShowPhrase(index)}
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-200"
                >
                  {showPhrases[index] ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <button
                onClick={() => handleRemovePhrase(index)}
                disabled={disabled || phrases.length === 1}
                className="p-2 text-red-400 hover:text-red-300 disabled:text-gray-600 disabled:cursor-not-allowed"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-4">
        <button
          onClick={handleAddPhrase}
          disabled={disabled || phrases.length >= 10}
          className="px-4 py-2 bg-gray-800 hover:bg-gray-700 disabled:bg-gray-900 disabled:cursor-not-allowed rounded-md transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Phrase
        </button>

        <button
          onClick={handleScan}
          disabled={disabled || phrases.every((p) => !p || !validateMnemonic(p))}
          className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:from-gray-700 disabled:to-gray-700 disabled:cursor-not-allowed rounded-md transition-all flex items-center gap-2 text-white font-medium"
        >
          <Search className="w-4 h-4" />
          Scan Wallets
        </button>
      </div>

      <div className="mt-4 text-xs text-gray-500">
        • Supports up to 10 seed phrases simultaneously
        <br />
        • Scans standard derivation paths used by Phantom, Solflare, Trust Wallet, Ledger, and CLI
        <br />• Your seed phrases are never sent anywhere - all processing happens locally
      </div>
    </div>
  );
};

export default SeedPhraseInput;
