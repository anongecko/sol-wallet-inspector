import React, { useState } from 'react';
import { Plus, Trash2, Eye, EyeOff, AlertCircle, Search } from 'lucide-react';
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
    <div className="mb-8 card p-6">
      <h2 className="text-2xl font-semibold mb-6 text-primary">Seed Phrases</h2>

      <div className="space-y-6">
        {phrases.map((phrase, index) => (
          <div key={index} className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-secondary">Phrase {index + 1}</span>
              {errors[index] && (
                <span className="text-sm text-error flex items-center gap-2 bg-surface px-3 py-1 rounded-lg border border-error">
                  <AlertCircle className="w-4 h-4" />
                  {errors[index]}
                </span>
              )}
            </div>
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <input
                  type={showPhrases[index] ? 'text' : 'password'}
                  value={phrase}
                  onChange={(e) => handlePhraseChange(index, e.target.value)}
                  placeholder="Enter 12 or 24 word seed phrase..."
                  className={`input pr-12 ${errors[index] ? 'border-error' : ''}`}
                  disabled={disabled}
                />
                <button
                  type="button"
                  onClick={() => toggleShowPhrase(index)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted hover:text-primary transition-colors p-1 rounded-md hover:bg-surface"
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
                className="p-3 text-error hover:text-error hover:bg-surface disabled:text-muted disabled:cursor-not-allowed transition-all rounded-xl border border-primary hover:border-error disabled:hover:border-primary"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex gap-4 flex-wrap">
        <button
          onClick={handleAddPhrase}
          disabled={disabled || phrases.length >= 10}
          className="btn btn-secondary"
        >
          <Plus className="w-4 h-4" />
          Add Phrase
        </button>

        <button
          onClick={handleScan}
          disabled={disabled || phrases.every((p) => !p || !validateMnemonic(p))}
          className="btn btn-primary px-8 glow"
        >
          <Search className="w-4 h-4" />
          Scan Wallets
        </button>
      </div>

      <div className="mt-6 p-4 bg-surface rounded-xl border border-primary">
        <div className="text-sm text-secondary space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-success rounded-full"></div>
            <span>Supports up to 10 seed phrases simultaneously</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-success rounded-full"></div>
            <span>
              Scans standard derivation paths used by Phantom, Solflare, Trust Wallet, Ledger, and
              CLI
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-success rounded-full"></div>
            <span>Your seed phrases are never sent anywhere - all processing happens locally</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeedPhraseInput;
