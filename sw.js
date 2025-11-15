import React, { useState, useEffect } from 'react';
import { Trash2, Plus, RefreshCw, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

export default function CryptoPortfolio() {
  const [tokens, setTokens] = useState([]);
  const [usdcBalance, setUsdcBalance] = useState(0);
  const [prices, setPrices] = useState({});
  const [eurRate, setEurRate] = useState(0);
  const [loading, setLoading] = useState(false);
  
  const [newToken, setNewToken] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newBuyPrice, setNewBuyPrice] = useState('');
  
  const [sellModal, setSellModal] = useState(null);
  const [sellAmount, setSellAmount] = useState('');
  const [sellPrice, setSellPrice] = useState('');

  useEffect(() => {
    loadData();
    fetchPrices();
    const interval = setInterval(fetchPrices, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const tokensData = await window.storage.get('crypto-tokens');
      const usdcData = await window.storage.get('crypto-usdc');
      
      if (tokensData) setTokens(JSON.parse(tokensData.value));
      if (usdcData) setUsdcBalance(parseFloat(usdcData.value));
    } catch (error) {
      console.log('Πρώτη φόρτωση');
    }
  };

  const saveData = async (newTokens, newUsdc) => {
    try {
      await window.storage.set('crypto-tokens', JSON.stringify(newTokens));
      await window.storage.set('crypto-usdc', newUsdc.toString());
    } catch (error) {
      console.error('Σφάλμα αποθήκευσης:', error);
    }
  };

  const fetchPrices = async () => {
    setLoading(true);
    try {
      const eurResponse = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=EURUSDT');
      const eurData = await eurResponse.json();
      setEurRate(parseFloat(eurData.price));

      const symbolsResponse = await fetch('https://api.binance.com/api/v3/ticker/price');
      const allPrices = await symbolsResponse.json();
      
      const priceMap = {};
      allPrices.forEach(item => {
        priceMap[item.symbol] = parseFloat(item.price);
      });
      
      setPrices(priceMap);
    } catch (error) {
      console.error('Σφάλμα φόρτωσης τιμών:', error);
    }
    setLoading(false);
  };

  const addToken = () => {
    if (!newToken || !newAmount || !newBuyPrice) return;
    
    const token = newToken.toUpperCase();
    const updatedTokens = [...tokens, {
      id: Date.now(),
      symbol: token,
      amount: parseFloat(newAmount),
      buyPrice: parseFloat(newBuyPrice)
    }];
    
    setTokens(updatedTokens);
    saveData(updatedTokens, usdcBalance);
    
    setNewToken('');
    setNewAmount('');
    setNewBuyPrice('');
  };

  const removeToken = (id) => {
    const updatedTokens = tokens.filter(t => t.id !== id);
    setTokens(updatedTokens);
    saveData(updatedTokens, usdcBalance);
  };

  const openSellModal = (token) => {
    setSellModal(token);
    setSellAmount('');
    setSellPrice(getCurrentPrice(token.symbol).toFixed(2));
  };

  const closeSellModal = () => {
    setSellModal(null);
    setSellAmount('');
    setSellPrice('');
  };

  const sellToken = () => {
    if (!sellModal || !sellAmount || !sellPrice) return;
    
    const amountToSell = parseFloat(sellAmount);
    const pricePerToken = parseFloat(sellPrice);
    
    if (amountToSell <= 0 || amountToSell > sellModal.amount) {
      alert('Μη έγκυρη ποσότητα πώλησης!');
      return;
    }
    
    const saleValue = amountToSell * pricePerToken;
    const newUsdcBalance = usdcBalance + saleValue;
    
    let updatedTokens;
    if (amountToSell === sellModal.amount) {
      updatedTokens = tokens.filter(t => t.id !== sellModal.id);
    } else {
      updatedTokens = tokens.map(t => 
        t.id === sellModal.id 
          ? { ...t, amount: t.amount - amountToSell }
          : t
      );
    }
    
    setTokens(updatedTokens);
    setUsdcBalance(newUsdcBalance);
    saveData(updatedTokens, newUsdcBalance);
    closeSellModal();
  };

  const updateUsdc = (value) => {
    const newValue = parseFloat(value) || 0;
    setUsdcBalance(newValue);
    saveData(tokens, newValue);
  };

  const getCurrentPrice = (symbol) => {
    return prices[`${symbol}USDT`] || 0;
  };

  const calculateTokenValue = (token) => {
    const currentPrice = getCurrentPrice(token.symbol);
    return token.amount * currentPrice;
  };

  const calculateProfit = (token) => {
    const currentPrice = getCurrentPrice(token.symbol);
    const invested = token.amount * token.buyPrice;
    const current = token.amount * currentPrice;
    return current - invested;
  };

  const calculateProfitPercent = (token) => {
    const profit = calculateProfit(token);
    const invested = token.amount * token.buyPrice;
    return invested > 0 ? (profit / invested) * 100 : 0;
  };

  const totalValue = tokens.reduce((sum, token) => sum + calculateTokenValue(token), 0) + usdcBalance;
  const totalInvested = tokens.reduce((sum, token) => sum + (token.amount * token.buyPrice), 0) + usdcBalance;
  const totalProfit = totalValue - totalInvested;
  const totalProfitPercent = totalInvested > 0 ? (totalProfit / totalInvested) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-3xl font-bold text-white">📊 Χαρτοφυλάκιο Crypto</h1>
            <button
              onClick={fetchPrices}
              disabled={loading}
              className="flex items-center gap-2 bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Ανανέωση
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-gray-300 text-sm mb-1">Συνολική Αξία</p>
              <p className="text-2xl font-bold text-white">${totalValue.toFixed(2)}</p>
              <p className="text-lg text-purple-300">€{(totalValue / eurRate).toFixed(2)}</p>
            </div>
            
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-gray-300 text-sm mb-1">Κέρδος/Ζημία</p>
              <p className={`text-2xl font-bold ${totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                ${totalProfit.toFixed(2)}
              </p>
              <div className="flex items-center gap-1">
                {totalProfit >= 0 ? <TrendingUp className="w-4 h-4 text-green-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}
                <p className={totalProfit >= 0 ? 'text-green-400' : 'text-red-400'}>
                  {totalProfitPercent.toFixed(2)}%
                </p>
              </div>
            </div>
            
            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
              <p className="text-gray-300 text-sm mb-1">EUR/USD</p>
              <p className="text-2xl font-bold text-white">{eurRate.toFixed(4)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
          <h2 className="text-xl font-bold text-white mb-4">💰 Υπόλοιπο USDC</h2>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <label className="text-gray-300 text-sm mb-2 block">Ποσό USDC</label>
              <input
                type="number"
                value={usdcBalance}
                onChange={(e) => updateUsdc(e.target.value)}
                placeholder="0.00"
                className="w-full bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            <div className="flex-1">
              <p className="text-gray-300 text-sm mb-2">Αξία σε EUR</p>
              <p className="text-2xl font-bold text-purple-300">€{(usdcBalance / eurRate).toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
          <h2 className="text-xl font-bold text-white mb-4">➕ Προσθήκη Token</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <input
              type="text"
              value={newToken}
              onChange={(e) => setNewToken(e.target.value)}
              placeholder="Σύμβολο (π.χ. BTC)"
              className="bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="number"
              value={newAmount}
              onChange={(e) => setNewAmount(e.target.value)}
              placeholder="Ποσότητα"
              className="bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <input
              type="number"
              value={newBuyPrice}
              onChange={(e) => setNewBuyPrice(e.target.value)}
              placeholder="Τιμή Αγοράς ($)"
              className="bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              onClick={addToken}
              className="bg-purple-500 hover:bg-purple-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Προσθήκη
            </button>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
          <h2 className="text-xl font-bold text-white mb-4">📈 Τα Tokens μου</h2>
          {tokens.length === 0 ? (
            <p className="text-gray-400 text-center py-8">Δεν έχετε προσθέσει tokens ακόμα</p>
          ) : (
            <div className="space-y-3">
              {tokens.map((token) => {
                const currentPrice = getCurrentPrice(token.symbol);
                const value = calculateTokenValue(token);
                const profit = calculateProfit(token);
                const profitPercent = calculateProfitPercent(token);
                
                return (
                  <div key={token.id} className="bg-white/5 rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-colors">
                    <div className="grid grid-cols-2 md:grid-cols-8 gap-4 items-center">
                      <div>
                        <p className="text-white font-bold text-lg">{token.symbol}</p>
                        <p className="text-gray-400 text-sm">{token.amount} τεμ.</p>
                      </div>
                      
                      <div>
                        <p className="text-gray-400 text-xs">Τιμή Αγοράς</p>
                        <p className="text-white font-semibold">${token.buyPrice.toFixed(2)}</p>
                      </div>
                      
                      <div>
                        <p className="text-gray-400 text-xs">Τρέχουσα Τιμή</p>
                        <p className="text-white font-semibold">${currentPrice.toFixed(2)}</p>
                      </div>
                      
                      <div>
                        <p className="text-gray-400 text-xs">Αξία</p>
                        <p className="text-white font-semibold">${value.toFixed(2)}</p>
                        <p className="text-purple-300 text-sm">€{(value / eurRate).toFixed(2)}</p>
                      </div>
                      
                      <div>
                        <p className="text-gray-400 text-xs">Κέρδος/Ζημία</p>
                        <p className={`font-semibold ${profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          ${profit.toFixed(2)}
                        </p>
                      </div>
                      
                      <div>
                        <p className="text-gray-400 text-xs">Ποσοστό</p>
                        <div className="flex items-center gap-1">
                          {profit >= 0 ? <TrendingUp className="w-4 h-4 text-green-400" /> : <TrendingDown className="w-4 h-4 text-red-400" />}
                          <p className={`font-semibold ${profit >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            {profitPercent.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                      
                      <button
                        onClick={() => openSellModal(token)}
                        className="bg-green-500/20 hover:bg-green-500/30 text-green-400 px-4 py-2 rounded-lg transition-colors font-semibold flex items-center justify-center gap-1"
                      >
                        <DollarSign className="w-4 h-4" />
                        Πώληση
                      </button>
                      
                      <button
                        onClick={() => removeToken(token.id)}
                        className="bg-red-500/20 hover:bg-red-500/30 text-red-400 p-2 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {sellModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-2xl p-6 max-w-md w-full border border-purple-500/30 shadow-2xl">
              <h3 className="text-2xl font-bold text-white mb-4">💰 Πώληση {sellModal.symbol}</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="text-gray-300 text-sm mb-2 block">
                    Διαθέσιμα: {sellModal.amount} τεμάχια
                  </label>
                  <input
                    type="number"
                    value={sellAmount}
                    onChange={(e) => setSellAmount(e.target.value)}
                    placeholder="Ποσότητα προς πώληση"
                    max={sellModal.amount}
                    className="w-full bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                
                <div>
                  <label className="text-gray-300 text-sm mb-2 block">
                    Τιμή Πώλησης (τρέχουσα: ${getCurrentPrice(sellModal.symbol).toFixed(2)})
                  </label>
                  <input
                    type="number"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="Τιμή πώλησης σε $"
                    className="w-full bg-white/5 border border-white/20 rounded-lg px-4 py-3 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
                
                {sellAmount && sellPrice && (
                  <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-4">
                    <p className="text-gray-300 text-sm">Θα λάβεις:</p>
                    <p className="text-2xl font-bold text-green-400">
                      ${(parseFloat(sellAmount) * parseFloat(sellPrice)).toFixed(2)} USDC
                    </p>
                    <p className="text-green-300 text-sm mt-1">
                      ≈ €{((parseFloat(sellAmount) * parseFloat(sellPrice)) / eurRate).toFixed(2)}
                    </p>
                  </div>
                )}
                
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={closeSellModal}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    Ακύρωση
                  </button>
                  <button
                    onClick={sellToken}
                    className="flex-1 bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
                  >
                    ✅ Πώληση
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}