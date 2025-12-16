import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Customer, Product, CartItem, Transaction } from '../types';
import { Search, Plus, Trash2, ShoppingCart, Award, Gift, Sparkles, Loader2, CheckCircle, MessageSquare, Zap, ChevronRight, Smartphone, Camera, Globe, Monitor, Printer, Copy, Edit2, UserPlus, X, Info, FileText } from 'lucide-react';
import { CustomerApproval } from './CustomerApproval';
import { Invoice } from './Invoice';
import { GoogleGenAI } from "@google/genai";

interface POSProps {
  customers: Customer[];
  products: Product[]; // Dynamic Products Prop
  transactions: Transaction[];
  onTransactionComplete: (transaction: Transaction) => void;
  onUpdateCustomerPoints: (customerId: string, newBalance: number, newPrints: number, freeCopiesUsed: number) => void;
  onRegisterCustomer: (name: string, mobile: string) => Customer;
}

// APOLLO SPECIFIC RULES (Adapted for K.B. Online World)
const KB_RULES = {
  pointsPer100Rupees: 5, // Basic point earning
  bonusThreshold: 2000,
  bonusPoints: 100,
  redemptionRate: 1, // 1 Point = ₹1
  maxRedeemPercent: 25,
  minRedeemPoints: 50,
  printTarget: 1000 // Sheets to trigger 100 free
};

const POSToast = ({ message, title, type }: { message: string, title: string, type: 'info' | 'success' | 'warning' }) => (
    <div className={`fixed top-6 right-6 z-50 p-4 rounded-xl shadow-2xl flex items-start gap-3 animate-in slide-in-from-right-full border-l-4 max-w-sm backdrop-blur-md ${
        type === 'success' ? 'bg-white/95 border-green-500 text-gray-800' : 
        type === 'warning' ? 'bg-white/95 border-amber-500 text-gray-800' :
        'bg-slate-800 border-indigo-500 text-white'
    }`}>
        <div className={`mt-0.5 p-1 rounded-full ${type === 'success' ? 'bg-green-100 text-green-600' : type === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-indigo-500/20 text-indigo-300'}`}>
            {type === 'success' ? <CheckCircle size={18} /> : type === 'warning' ? <Zap size={18} /> : <MessageSquare size={18} />}
        </div>
        <div>
            <p className={`text-xs font-bold uppercase tracking-wider mb-0.5 ${type !== 'info' ? 'opacity-70' : 'text-indigo-300'}`}>{title}</p>
            <p className="text-sm font-medium leading-snug">{message}</p>
        </div>
    </div>
);

// Helper to get icon based on product type
const getProductIcon = (name: string, cat: string) => {
    const n = name.toLowerCase();
    if (n.includes('xerox') || n.includes('print')) return <Printer size={18} />;
    if (n.includes('cctv') || n.includes('camera')) return <Camera size={18} />;
    if (n.includes('mobile') || n.includes('glass')) return <Smartphone size={18} />;
    if (n.includes('app') || n.includes('pan') || n.includes('aadhaar')) return <Globe size={18} />;
    if (n.includes('ro') || n.includes('inverter')) return <Zap size={18} />;
    return <Monitor size={18} />;
};

export const POS: React.FC<POSProps> = ({ customers, products, transactions, onTransactionComplete, onUpdateCustomerPoints, onRegisterCustomer }) => {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // AI State
  const [aiBonus, setAiBonus] = useState<{ points: number; reason: string } | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // UI States
  const [showApproval, setShowApproval] = useState(false);
  const [pendingRedemption, setPendingRedemption] = useState(0);
  const [lastTransaction, setLastTransaction] = useState<Transaction | null>(null);
  const [notification, setNotification] = useState<{msg: string, title: string, type: 'info' | 'success' | 'warning'} | null>(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddName, setQuickAddName] = useState('');
  const [quickAddMobile, setQuickAddMobile] = useState('');

  // Free Copy Redemption Toggle
  const [isUsingFreeCopies, setIsUsingFreeCopies] = useState(false);

  // Searchable Customer State
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Cart Editing State
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);

  const selectedCustomer = useMemo(() => 
    customers.find(c => c.id === selectedCustomerId), 
    [customers, selectedCustomerId]
  );

  // Filter customers for dropdown
  const filteredCustomers = useMemo(() => {
    if (!customerSearchQuery) return customers;
    const lowerQ = customerSearchQuery.toLowerCase();
    return customers.filter(c => 
        c.name.toLowerCase().includes(lowerQ) || 
        c.mobile.includes(lowerQ)
    );
  }, [customers, customerSearchQuery]);

  useEffect(() => {
    // Reset toggle when customer changes
    setIsUsingFreeCopies(false);
  }, [selectedCustomerId]);

  useEffect(() => {
    // Close dropdown when clicking outside
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsCustomerDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (notification) {
        const timer = setTimeout(() => setNotification(null), 5000);
        return () => clearTimeout(timer);
    }
  }, [notification]);

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.id !== productId));
  };

  const updateItemQuantity = (productId: string, newQty: number) => {
    if (isNaN(newQty) || newQty < 1) return;
    setCart(prev => prev.map(item => {
      if (item.id === productId) {
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  // Allow Dynamic Price Changes in Cart
  const updateItemPrice = (productId: string, newPrice: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === productId) return { ...item, price: newPrice };
      return item;
    }));
    setEditingPriceId(null);
  };

  const handleQuickAdd = () => {
      if (!quickAddName || !quickAddMobile) return;
      const newCust = onRegisterCustomer(quickAddName, quickAddMobile);
      setSelectedCustomerId(newCust.id);
      setCustomerSearchQuery(newCust.name); // Auto-fill name
      setShowQuickAdd(false);
      setQuickAddName('');
      setQuickAddMobile('');
      setNotification({
          type: 'success',
          title: 'Customer Added',
          msg: `${newCust.name} added & selected!`
      });
  };

  const handleCustomerSelect = (customer: Customer) => {
      setSelectedCustomerId(customer.id);
      setCustomerSearchQuery(customer.name);
      setIsCustomerDropdownOpen(false);
  };

  const clearCustomerSelection = () => {
      setSelectedCustomerId('');
      setCustomerSearchQuery('');
  };

  // --- LOGIC ENGINE ---
  const totals = useMemo(() => {
    // 1. Calculate Printable Pages first (Cart items that are Xerox/Print)
    const printItems = cart.filter(i => {
        const name = i.name.toLowerCase();
        const isService = i.category === 'service';
        return isService && (name.includes('xerox') || name.includes('print') || name.includes('copy'));
    });
    
    const cartSheetCount = printItems.reduce((sum, i) => sum + i.quantity, 0);

    // 2. Determine Logic for Free Copies
    // If user enabled "Use Free Copies", we discount the Xerox items up to the limit of available free copies
    let freeCopiesToRedeem = 0;
    let availableWallet = selectedCustomer ? (selectedCustomer.freeCopiesAvailable || 0) : 0;

    if (isUsingFreeCopies && availableWallet > 0) {
        // We can redeem up to the total sheets in cart, or total available in wallet
        freeCopiesToRedeem = Math.min(cartSheetCount, availableWallet);
    }

    // 3. Calculate Subtotal with logic
    // If freeCopiesToRedeem > 0, we need to reduce the price of Xerox items effectively
    let remainingFreeToApply = freeCopiesToRedeem;
    
    const calculatedSubTotal = cart.reduce((sum, item) => {
        // Is this a print item?
        const isPrint = item.category === 'service' && 
                       (item.name.toLowerCase().includes('xerox') || item.name.toLowerCase().includes('print') || item.name.toLowerCase().includes('copy'));
        
        if (isPrint && remainingFreeToApply > 0) {
            // How many of this item can be free?
            const freeQty = Math.min(item.quantity, remainingFreeToApply);
            const paidQty = item.quantity - freeQty;
            remainingFreeToApply -= freeQty;
            return sum + (item.price * paidQty); // Only add price for paid quantity
        }
        
        return sum + (item.price * item.quantity);
    }, 0);
    
    // Logic: 5 pts per 100rs spent (on PAID amount)
    const basePoints = Math.floor(calculatedSubTotal / 100) * KB_RULES.pointsPer100Rupees;

    // Bonus: If bill > 2000 (e.g. CCTV purchase), add bonus
    let bonusPoints = 0;
    if (calculatedSubTotal >= KB_RULES.bonusThreshold) {
        bonusPoints = KB_RULES.bonusPoints;
    }

    // AI Add-on
    const aiPoints = aiBonus ? aiBonus.points : 0;
    const totalEarnedPoints = basePoints + bonusPoints + aiPoints;

    return { 
        subTotal: calculatedSubTotal, 
        totalEarnedPoints,
        netTotal: calculatedSubTotal,
        cartSheetCount,
        basePoints,
        bonusPoints,
        freeCopiesToRedeem
    };
  }, [cart, aiBonus, isUsingFreeCopies, selectedCustomer]);

  const redemptionInfo = useMemo(() => {
    if (!selectedCustomer) return { canRedeem: false, maxRedeemable: 0, reason: 'Select Customer' };
    
    // Rule: Max 25% of bill can be paid via points
    const maxByBillRule = Math.floor((totals.netTotal * KB_RULES.maxRedeemPercent) / 100);
    const available = selectedCustomer.pointsBalance;
    const actualRedeemable = Math.min(maxByBillRule, available);

    if (actualRedeemable < KB_RULES.minRedeemPoints) {
      return { 
        canRedeem: false, 
        maxRedeemable: 0, 
        reason: `Min ${KB_RULES.minRedeemPoints} pts required` 
      };
    }

    return { 
      canRedeem: true, 
      maxRedeemable: actualRedeemable, 
      reason: 'Eligible' 
    };

  }, [totals.netTotal, selectedCustomer]);

  // --- AI HANDLER ---
  const analyzeCartWithAI = async () => {
    if (cart.length === 0) return;
    setIsAiLoading(true);
    setAiBonus(null);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = `
            Analyze this K.B. Online World cart.
            Customer: ${selectedCustomer ? selectedCustomer.name : 'Walk-in'}
            Items: ${cart.map(c => `${c.name} (Qty: ${c.quantity})`).join(', ')}
            
            Reward logic:
            - Buying CCTV or Inverter (High Value)? Give 'Security Bonus' (50-100 pts).
            - Buying multiple Online Applications? Give 'Digital India Bonus' (20 pts).
            - Buying Mobile Accessories? Give 'Techie Bonus' (10 pts).
            
            Return JSON: { "points": number, "reason": "short string" }
        `;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' }
        });
        setAiBonus(JSON.parse(response.text));
    } catch (e) { console.error(e); } 
    finally { setIsAiLoading(false); }
  };

  // --- CHECKOUT FLOW ---
  const handleCheckoutInitiation = () => {
    if (cart.length === 0) return;
    if (redemptionInfo.canRedeem) {
      setPendingRedemption(redemptionInfo.maxRedeemable);
      setShowApproval(true);
    } else {
      finalizeTransaction(0);
    }
  };

  const finalizeTransaction = (pointsUsed: number) => {
    const redeemedVal = pointsUsed * KB_RULES.redemptionRate;
    const finalAmt = totals.netTotal - redeemedVal;
    
    // Construct Items with accurate pricing (some might be free)
    let remainingFreeRedemption = totals.freeCopiesToRedeem;
    const finalItems = cart.map(item => {
        const isPrint = item.category === 'service' && 
                       (item.name.toLowerCase().includes('xerox') || item.name.toLowerCase().includes('print') || item.name.toLowerCase().includes('copy'));
        
        if (isPrint && remainingFreeRedemption > 0) {
             const freeQty = Math.min(item.quantity, remainingFreeRedemption);
             remainingFreeRedemption -= freeQty;
             return { ...item, isFreeRedemption: freeQty > 0 }; 
        }
        return item;
    });

    // Calculate free wallet snapshot: Current Available - Redeemed in this txn
    // Note: If they earned new free copies in this txn, that logic is in App.tsx handleUpdateCustomerStats, 
    // but for the receipt we usually show the state "as of this txn". 
    // Ideally we want the final balance after this txn.
    // Since App.tsx calculates final, we can approximate or rely on App.tsx to update, but Invoice uses this txn object.
    // Let's snapshot the *current available* minus *redeemed*. 
    // (New earnings are technically future available, but let's just use current available - redeemed)
    const currentFree = selectedCustomer ? (selectedCustomer.freeCopiesAvailable || 0) : 0;
    const snapshotFree = Math.max(0, currentFree - totals.freeCopiesToRedeem);

    const newTxn: Transaction = {
      id: `KB-${Math.floor(Math.random() * 10000)}`,
      billNo: `${3000 + Math.floor(Math.random() * 100)}`,
      date: new Date().toLocaleString(),
      customerName: selectedCustomer ? selectedCustomer.name : 'Walk-in Customer',
      items: finalItems,
      subTotal: totals.subTotal, // This is the amount AFTER Free Copy deduction but BEFORE Point Redemption
      pointsRedeemed: pointsUsed,
      redeemedValue: redeemedVal,
      finalAmount: finalAmt,
      pointsEarned: totals.totalEarnedPoints,
      balanceAfter: selectedCustomer ? (selectedCustomer.pointsBalance - pointsUsed + totals.totalEarnedPoints) : 0,
      customerPrintCount: selectedCustomer ? (selectedCustomer.printCount || 0) + totals.cartSheetCount : undefined,
      freeCopiesSnapshot: snapshotFree,
      aiPoints: aiBonus ? aiBonus.points : 0,
      aiReason: aiBonus ? aiBonus.reason : undefined
    };

    if (selectedCustomer) {
        onUpdateCustomerPoints(
            selectedCustomer.id, 
            newTxn.balanceAfter,
            totals.cartSheetCount, // Add these sheets to cumulative total
            totals.freeCopiesToRedeem // Deduct these free copies from wallet
        );
    }
    
    onTransactionComplete(newTxn);
    
    // Show success notification
    setTimeout(() => setNotification({
        type: 'success',
        title: 'Transaction Successful',
        msg: `Bill #${newTxn.billNo} printed. ${newTxn.pointsEarned} Points added.`
    }), 500);

    setLastTransaction(newTxn);
    setShowApproval(false);
    setCart([]);
    setAiBonus(null);
    clearCustomerSelection();
    setIsUsingFreeCopies(false);
  };

  // Helper for Xerox Logic Display
  const xeroxStats = useMemo(() => {
      if (!selectedCustomer) return null;
      const total = selectedCustomer.printCount || 0;
      const target = 1000;
      
      // Example: 1250 total.
      // Current cycle progress: 250 / 1000
      const currentCycleSheets = total % target;
      const sheetsNeeded = target - currentCycleSheets;
      
      return {
          totalLifetime: total,
          currentCycleSheets,
          sheetsNeeded,
          freeWallet: selectedCustomer.freeCopiesAvailable || 0
      };
  }, [selectedCustomer]);

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 lg:gap-6 p-4 lg:p-6 bg-slate-100 relative font-sans">
      {notification && <POSToast title={notification.title} message={notification.msg} type={notification.type} />}

      {/* LEFT: Product Catalog */}
      <div className="w-full lg:w-1/3 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
        <div className="p-4 border-b border-slate-100">
           <div className="flex items-center gap-2 mb-3 text-slate-800 font-bold tracking-tight">
                <Globe className="text-indigo-600" size={20} />
                <span>SERVICES & ITEMS</span>
           </div>
          <div className="relative">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search (e.g. CCTV, Pan Card)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())).map(product => (
            <div key={product.id} 
              onClick={() => addToCart(product)}
              className="group p-3 rounded-xl border border-slate-100 hover:border-indigo-600 hover:bg-indigo-50/50 cursor-pointer transition-all flex justify-between items-center bg-white shadow-sm hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                 <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${product.category === 'service' ? 'bg-blue-100 text-blue-600' : 'bg-orange-100 text-orange-600'}`}>
                    {getProductIcon(product.name, product.category)}
                 </div>
                 <div>
                    <p className="font-bold text-slate-800 text-sm group-hover:text-indigo-900">{product.name}</p>
                    <p className="text-xs text-slate-500 font-mono mt-0.5">₹{product.price}</p>
                 </div>
              </div>
              <Plus size={18} className="text-slate-300 group-hover:text-indigo-600 transition-colors" />
            </div>
          ))}
          {products.length === 0 && (
             <div className="p-8 text-center text-gray-400 text-sm">No items found in inventory. Go to Dashboard to add items.</div>
          )}
        </div>
      </div>

      {/* MIDDLE: Bill */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col relative overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <ShoppingCart size={18} className="text-slate-400" /> Current Bill
          </h2>
          <button
            onClick={analyzeCartWithAI}
            disabled={isAiLoading || cart.length === 0}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-all"
          >
             {isAiLoading ? <Loader2 size={14} className="animate-spin"/> : <Sparkles size={14} />}
             AI Bonus Check
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 relative bg-slate-50/50">
          {aiBonus && (
            <div className="mb-4 p-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl shadow-lg flex items-center justify-between animate-in slide-in-from-top-2">
                <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-1.5 rounded-lg"><Gift size={16} /></div>
                    <div>
                        <p className="text-[10px] font-bold uppercase opacity-80">AI Promotion</p>
                        <p className="font-bold text-sm leading-none">{aiBonus.reason}</p>
                    </div>
                </div>
                <div className="bg-white text-indigo-700 px-3 py-1 rounded-lg font-bold text-sm shadow-sm">
                    +{aiBonus.points} Pts
                </div>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
              <ShoppingCart size={48} className="mb-4 opacity-20" />
              <p className="font-medium text-sm">Cart is empty</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.id} className="group flex justify-between items-center mb-3 p-3 bg-white rounded-xl border border-slate-200 hover:border-indigo-300 hover:shadow-sm transition-all">
                <div className="flex-1">
                  <h4 className="font-bold text-slate-800 text-sm">{item.name}</h4>
                  
                  {/* Editable Price Display */}
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                      {editingPriceId === item.id ? (
                          <input 
                            type="number"
                            className="w-20 px-1 py-0.5 border border-indigo-300 rounded text-slate-800 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            defaultValue={item.price}
                            onBlur={(e) => updateItemPrice(item.id, Number(e.target.value))}
                            onKeyDown={(e) => { if (e.key === 'Enter') updateItemPrice(item.id, Number(e.currentTarget.value)) }}
                            autoFocus
                          />
                      ) : (
                          <span onClick={() => setEditingPriceId(item.id)} className="cursor-pointer hover:text-indigo-600 hover:underline flex items-center gap-1" title="Click to edit price">
                              ₹{item.price} <Edit2 size={10} className="opacity-50"/>
                          </span>
                      )}
                      <span>x {item.quantity}</span>
                  </div>

                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center bg-slate-100 rounded-lg p-1">
                    <button onClick={() => updateItemQuantity(item.id, item.quantity - 1)} className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-md text-slate-600 transition-all font-bold">-</button>
                    <input 
                        type="number" 
                        value={item.quantity}
                        onChange={(e) => updateItemQuantity(item.id, parseInt(e.target.value) || 1)}
                        className="w-14 text-center bg-transparent font-mono font-bold text-slate-800 focus:outline-none"
                    />
                    <button onClick={() => updateItemQuantity(item.id, item.quantity + 1)} className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-md text-slate-600 transition-all font-bold">+</button>
                  </div>
                  <div className="text-right w-20">
                    <p className="font-bold text-slate-900">₹{item.price * item.quantity}</p>
                  </div>
                  <button onClick={() => removeFromCart(item.id)} className="text-slate-400 hover:text-red-500 p-2">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200">
            {/* FREE COPY REDEMPTION TOGGLE */}
            {selectedCustomer && (selectedCustomer.freeCopiesAvailable || 0) > 0 && totals.cartSheetCount > 0 && (
                <div className="mb-4 p-3 bg-teal-50 border border-teal-200 rounded-xl flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="bg-teal-100 p-1.5 rounded-full text-teal-600"><Copy size={14}/></div>
                        <div>
                             <p className="text-xs font-bold text-teal-800">Use Free Copies?</p>
                             <p className="text-[10px] text-teal-600">Wallet Balance: <span className="font-bold">{selectedCustomer.freeCopiesAvailable} Sheets</span></p>
                        </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={isUsingFreeCopies} onChange={() => setIsUsingFreeCopies(!isUsingFreeCopies)} />
                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                </div>
            )}

            <div className="flex justify-between text-sm text-slate-500 mb-2 font-mono">
                <span>Subtotal</span>
                <span>₹{totals.subTotal}</span>
            </div>

            {isUsingFreeCopies && totals.freeCopiesToRedeem > 0 && (
                <div className="flex justify-between text-sm text-teal-600 mb-2 font-mono">
                    <span>Free Copies Applied</span>
                    <span>-{totals.freeCopiesToRedeem} Sheets</span>
                </div>
            )}
            
            <div className="flex justify-between text-sm text-indigo-600 mb-4 bg-indigo-50 p-2 rounded-lg border border-indigo-100">
                <div className="flex items-center gap-2 group relative cursor-help">
                    <Award size={16}/> 
                    <span className="font-bold">Est. Points</span>
                    <Info size={12} className="opacity-50 group-hover:opacity-100"/>
                    
                    {/* POINT BREAKDOWN TOOLTIP */}
                    <div className="absolute bottom-full left-0 mb-2 w-48 bg-slate-800 text-white text-xs p-2 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 pointer-events-none">
                        <div className="space-y-1">
                            <div className="flex justify-between"><span>Base:</span> <span>{totals.basePoints}</span></div>
                            <div className="flex justify-between text-yellow-300"><span>Bonus:</span> <span>{totals.bonusPoints}</span></div>
                            {aiBonus && <div className="flex justify-between text-purple-300"><span>AI:</span> <span>{aiBonus.points}</span></div>}
                            <div className="border-t border-slate-600 mt-1 pt-1 font-bold text-right">= {totals.totalEarnedPoints}</div>
                        </div>
                    </div>
                </div>
                <span className="font-bold">+{totals.totalEarnedPoints} Pts</span>
            </div>

            <div className="flex justify-between items-end border-t border-slate-100 pt-3">
                <span className="text-slate-500 font-medium">Total Amount</span>
                <span className="text-2xl font-bold text-slate-900">₹{totals.netTotal.toLocaleString()}</span>
            </div>
        </div>
      </div>

      {/* RIGHT: Customer & Pay */}
      <div className="w-full lg:w-1/3 flex flex-col gap-4">
        <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex justify-between items-center">
                <span>Customer Profile</span>
                <button 
                    onClick={() => setShowQuickAdd(true)}
                    className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-1 rounded border border-indigo-100 flex items-center gap-1 hover:bg-indigo-100"
                >
                    <UserPlus size={12} /> Add New
                </button>
            </h3>

            {showQuickAdd && (
                <div className="mb-4 p-3 bg-slate-50 rounded-xl border border-indigo-200 animate-in slide-in-from-top-2">
                    <div className="flex justify-between items-center mb-2">
                         <span className="text-xs font-bold text-indigo-800">Quick Register</span>
                         <X size={14} className="text-slate-400 cursor-pointer" onClick={() => setShowQuickAdd(false)}/>
                    </div>
                    <input 
                        className="w-full text-sm p-2 rounded border mb-2" 
                        placeholder="Customer Name"
                        value={quickAddName}
                        onChange={e => setQuickAddName(e.target.value)}
                    />
                    <input 
                        className="w-full text-sm p-2 rounded border mb-2" 
                        placeholder="Mobile Number"
                        value={quickAddMobile}
                        onChange={e => setQuickAddMobile(e.target.value)}
                    />
                    <button 
                        onClick={handleQuickAdd}
                        className="w-full bg-indigo-600 text-white text-xs font-bold py-2 rounded hover:bg-indigo-700"
                    >
                        Save & Select
                    </button>
                </div>
            )}

            {/* SEARCHABLE CUSTOMER INPUT */}
            <div className="relative mb-4" ref={dropdownRef}>
                <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 focus-within:ring-2 focus-within:ring-indigo-500 focus-within:bg-white transition-all">
                    <Search className="ml-3 text-slate-400" size={18} />
                    <input 
                        type="text" 
                        className="w-full p-3 bg-transparent outline-none text-sm font-medium"
                        placeholder="Search Customer (Name / Mobile)"
                        value={customerSearchQuery}
                        onChange={(e) => {
                            setCustomerSearchQuery(e.target.value);
                            setIsCustomerDropdownOpen(true);
                            if(e.target.value === '') setSelectedCustomerId('');
                        }}
                        onFocus={() => setIsCustomerDropdownOpen(true)}
                    />
                    {selectedCustomerId && (
                        <button onClick={clearCustomerSelection} className="p-2 text-slate-400 hover:text-red-500">
                            <X size={16} />
                        </button>
                    )}
                </div>

                {/* DROPDOWN RESULTS */}
                {isCustomerDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-slate-100 max-h-60 overflow-y-auto z-50">
                        {filteredCustomers.length > 0 ? (
                            filteredCustomers.map(c => (
                                <div 
                                    key={c.id} 
                                    onClick={() => handleCustomerSelect(c)}
                                    className="p-3 hover:bg-indigo-50 cursor-pointer border-b border-slate-50 last:border-0"
                                >
                                    <p className="text-sm font-bold text-slate-800">{c.name}</p>
                                    <p className="text-xs text-slate-500 font-mono">{c.mobile}</p>
                                </div>
                            ))
                        ) : (
                            <div className="p-4 text-center text-slate-400 text-xs">
                                No customers found. <br/> Use "Add New" to register.
                            </div>
                        )}
                    </div>
                )}
            </div>
            
            {selectedCustomer && xeroxStats ? (
                <>
                <div className="bg-slate-900 rounded-xl p-5 text-white relative overflow-hidden mb-4 group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
                    
                    {/* RULES INFO TOOLTIP (Inside Wallet) */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <div className="relative group/info">
                            <Info size={16} className="text-slate-500 hover:text-white cursor-help"/>
                            <div className="absolute right-0 top-full mt-2 w-48 bg-slate-800 border border-slate-700 p-3 rounded-lg text-[10px] text-slate-300 shadow-xl opacity-0 invisible group-hover/info:opacity-100 group-hover/info:visible z-50 pointer-events-none">
                                <p className="font-bold text-white border-b border-slate-600 mb-1 pb-1">Point Rules</p>
                                <ul className="list-disc pl-3 space-y-1">
                                    <li>{KB_RULES.pointsPer100Rupees} pts per ₹100 spent</li>
                                    <li>Bonus {KB_RULES.bonusPoints} pts if bill &gt; ₹{KB_RULES.bonusThreshold}</li>
                                    <li>1 Point = ₹{KB_RULES.redemptionRate}</li>
                                </ul>
                            </div>
                         </div>
                    </div>

                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <p className="text-slate-400 text-xs font-bold uppercase">Points Wallet</p>
                                <p className="text-3xl font-bold tracking-tight">
                                    {selectedCustomer.pointsBalance} <span className="text-sm font-normal opacity-70">Pts</span>
                                </p>
                            </div>
                            <div className="px-2 py-1 bg-white/10 rounded text-xs font-bold uppercase tracking-wider text-indigo-300 border border-white/10">
                                {selectedCustomer.tier}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 1000 COPIES CHALLENGE WIDGET */}
                <div className="bg-white rounded-xl p-4 border-2 border-slate-100 shadow-sm relative overflow-hidden">
                     {/* Background icon decoration */}
                    <FileText className="absolute right-[-10px] bottom-[-10px] text-slate-100 w-24 h-24 rotate-12" />
                    
                    <h4 className="text-xs font-bold text-slate-800 uppercase flex items-center gap-1 mb-3 relative z-10">
                        <Copy size={12} className="text-indigo-600"/> Xerox Loyalty (A4)
                    </h4>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-2 mb-3 relative z-10">
                        <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                            <p className="text-[10px] text-slate-500 font-bold uppercase">Total Taken</p>
                            <p className="text-xl font-bold text-slate-800">
                                {xeroxStats.totalLifetime} <span className="text-xs text-slate-400 font-medium">Pgs</span>
                            </p>
                        </div>
                        <div className="bg-teal-50 p-2 rounded-lg border border-teal-200">
                            <p className="text-[10px] text-teal-600 font-bold uppercase">Free Wallet</p>
                            <p className="text-xl font-bold text-teal-700">{xeroxStats.freeWallet} <span className="text-[10px]">Pgs</span></p>
                        </div>
                    </div>

                    {/* Next Reward Progress */}
                    <div className="relative z-10">
                        <div className="flex justify-between text-[10px] font-bold mb-1">
                            <span className="text-slate-500">Cycle Progress</span>
                            <span className="text-indigo-600">{xeroxStats.currentCycleSheets} / {KB_RULES.printTarget}</span>
                        </div>
                        
                        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden mb-2 border border-slate-200">
                            <div 
                                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500 relative"
                                style={{ width: `${(xeroxStats.currentCycleSheets / KB_RULES.printTarget) * 100}%` }}
                            >
                                <div className="absolute top-0 left-0 w-full h-full bg-white/20 animate-pulse"></div>
                            </div>
                        </div>

                        {/* Attractive Motivation Box */}
                        <div className="text-center bg-indigo-50 rounded-lg p-2 border border-indigo-100">
                             {xeroxStats.sheetsNeeded > 0 ? (
                                <>
                                    <p className="text-xs text-indigo-800 font-bold">
                                        🎯 Reach {KB_RULES.printTarget} Pages
                                    </p>
                                    <p className="text-[11px] text-indigo-600 mt-0.5 leading-tight">
                                        Print <span className="font-extrabold text-indigo-700 bg-indigo-200 px-1 rounded text-xs">{xeroxStats.sheetsNeeded}</span> more pages to unlock <span className="font-bold text-orange-600 uppercase">+100 FREE!</span>
                                    </p>
                                </>
                             ) : (
                                <p className="text-xs font-bold text-green-600 flex items-center justify-center gap-1">
                                    <Gift size={12}/> Reward Unlocked! Check Wallet.
                                </p>
                             )}
                        </div>
                    </div>
                </div>
                </>
            ) : (
                <div className="text-center py-6 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200 text-slate-400 text-sm">
                    Search customer to load<br/>Loyalty Wallet
                </div>
            )}
        </div>

        {/* Redemption Widget */}
        {selectedCustomer && cart.length > 0 && (
            <div className={`p-5 rounded-2xl shadow-sm border-l-4 transition-all ${redemptionInfo.canRedeem ? 'bg-white border-green-500 shadow-lg' : 'bg-slate-50 border-slate-300 opacity-60'}`}>
                <div className="flex justify-between items-start mb-2">
                    <h4 className={`font-bold text-sm uppercase tracking-wide ${redemptionInfo.canRedeem ? 'text-green-600' : 'text-slate-500'}`}>
                        {redemptionInfo.canRedeem ? 'Points Redemption' : 'No Points Redemption'}
                    </h4>
                    {redemptionInfo.canRedeem && <Gift size={18} className="text-green-500" />}
                </div>
                
                {redemptionInfo.canRedeem ? (
                    <div>
                        <p className="text-3xl font-bold text-slate-800">₹{redemptionInfo.maxRedeemable}</p>
                        <p className="text-xs text-slate-500 mt-1">Pay ₹{redemptionInfo.maxRedeemable} using points</p>
                    </div>
                ) : (
                    <p className="text-sm text-slate-500">{redemptionInfo.reason}</p>
                )}
            </div>
        )}

        {/* Pay Button */}
        <button 
            disabled={cart.length === 0}
            onClick={handleCheckoutInitiation}
            className="mt-auto bg-indigo-600 hover:bg-indigo-700 text-white p-4 rounded-2xl font-bold text-lg shadow-xl shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-between group"
        >
            <span className="flex flex-col items-start leading-none">
                <span className="text-xs opacity-70 font-normal uppercase mb-1">Print Bill</span>
                <span>₹{totals.netTotal.toLocaleString()}</span>
            </span>
            <span className="bg-white/20 p-2 rounded-lg group-hover:bg-white/30 transition-colors">
                <ChevronRight size={24} />
            </span>
        </button>
      </div>

      {/* MODALS */}
      {showApproval && selectedCustomer && (
        <CustomerApproval 
            billAmount={totals.netTotal}
            availablePoints={selectedCustomer.pointsBalance}
            maxRedeemable={pendingRedemption}
            onApprove={() => finalizeTransaction(pendingRedemption)}
            onDecline={() => finalizeTransaction(0)}
        />
      )}

      {lastTransaction && (
        <Invoice 
            transaction={lastTransaction} 
            onClose={() => setLastTransaction(null)} 
        />
      )}
    </div>
  );
};