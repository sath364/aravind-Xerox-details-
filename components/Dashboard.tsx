import React, { useState, useEffect } from 'react';
import { Customer, Transaction, Product } from '../types';
import { Users, TrendingUp, AlertCircle, Coins, Package, Edit2, Trash2, Plus, Save, X, Search, MessageSquare, Copy, CheckCircle } from 'lucide-react';

interface DashboardProps {
  customers: Customer[];
  transactions: Transaction[];
  products: Product[];
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  initialTab?: 'overview' | 'inventory' | 'customers'; // Added prop for navigation control
}

export const Dashboard: React.FC<DashboardProps> = ({ 
    customers, 
    transactions, 
    products, 
    onAddProduct, 
    onUpdateProduct, 
    onDeleteProduct,
    initialTab = 'overview'
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'inventory' | 'customers'>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Sync prop changes to state
  useEffect(() => {
      setActiveTab(initialTab);
  }, [initialTab]);
  
  // Stats Calculation
  const totalLiability = customers.reduce((acc, c) => acc + c.pointsBalance, 0);
  const totalSales = transactions.reduce((acc, t) => acc + t.finalAmount, 0);
  const pointsRedeemedToday = transactions.reduce((acc, t) => acc + t.pointsRedeemed, 0);

  // Inventory State
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Forms
  const [newProduct, setNewProduct] = useState<Partial<Product>>({ name: '', price: 0, category: 'general' });
  const [editProduct, setEditProduct] = useState<Partial<Product>>({});
  
  // Fake SMS State
  const [sentSmsId, setSentSmsId] = useState<string | null>(null);

  const handleSaveNew = () => {
    if (!newProduct.name || !newProduct.price) return;
    onAddProduct({
        id: `P_${Date.now()}`,
        name: newProduct.name,
        price: Number(newProduct.price),
        category: newProduct.category as any || 'general'
    });
    setNewProduct({ name: '', price: 0, category: 'general' });
    setIsAdding(false);
  };

  const startEdit = (p: Product) => {
      setEditingId(p.id);
      setEditProduct({ ...p });
  };

  const saveEdit = () => {
      if (editingId && editProduct.name) {
          onUpdateProduct(editProduct as Product);
          setEditingId(null);
          setEditProduct({});
      }
  };

  const sendReminder = (c: Customer) => {
      setSentSmsId(c.id);
      setTimeout(() => setSentSmsId(null), 3000);
  };

  // Helper to calculate cyclic remaining sheets
  const calculateRemaining = (current: number) => {
      const target = 1000;
      const remainder = current % target;
      // If exactly 1000, 2000, etc., remainder is 0, so remaining is 1000 (start of new cycle)
      // If 0, remaining is 1000.
      return target - remainder;
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-full">
      
      {/* Dashboard Header & Tabs */}
      <div className="flex justify-between items-center mb-6">
        <div>
            <h2 className="text-2xl font-bold text-gray-800">Owner Dashboard</h2>
            <span className="text-sm text-gray-500">Manage business & inventory</span>
        </div>
        {/* Simple Tab Switcher (Optional if sidebar is used, but good for context) */}
        <div className="bg-white p-1 rounded-lg border border-gray-200 shadow-sm flex">
            <button 
                onClick={() => setActiveTab('overview')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'overview' ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}
            >
                Overview
            </button>
            <button 
                onClick={() => setActiveTab('inventory')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'inventory' ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}
            >
                Product Manager
            </button>
            <button 
                onClick={() => setActiveTab('customers')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'customers' ? 'bg-indigo-600 text-white shadow' : 'text-gray-500 hover:text-gray-800'}`}
            >
                Customer List
            </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <>
            {/* STAT CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div>
                    <p className="text-sm font-medium text-gray-500">Total Points Liability</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{totalLiability.toLocaleString()} pts</h3>
                    </div>
                    <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
                    <AlertCircle size={20} />
                    </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">Pending value: ₹{totalLiability.toLocaleString()}</p>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div>
                    <p className="text-sm font-medium text-gray-500">Today's Sales</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">₹{totalSales.toLocaleString()}</h3>
                    </div>
                    <div className="p-2 bg-green-100 rounded-lg text-green-600">
                    <TrendingUp size={20} />
                    </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">{transactions.length} transactions processed</p>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div>
                    <p className="text-sm font-medium text-gray-500">Points Redeemed Today</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{pointsRedeemedToday}</h3>
                    </div>
                    <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                    <Coins size={20} />
                    </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">Customers saved ₹{pointsRedeemedToday}</p>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-start">
                    <div>
                    <p className="text-sm font-medium text-gray-500">Total Customers</p>
                    <h3 className="text-2xl font-bold text-gray-900 mt-1">{customers.length}</h3>
                    </div>
                    <div className="p-2 bg-indigo-100 rounded-lg text-indigo-600">
                    <Users size={20} />
                    </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">Active database</p>
                </div>
            </div>

            {/* Recent Ledger */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-800">Recent Transactions (Audit Log)</h3>
                </div>
                <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 text-gray-500">
                    <tr>
                        <th className="px-6 py-3 font-medium">Txn ID</th>
                        <th className="px-6 py-3 font-medium">Customer</th>
                        <th className="px-6 py-3 font-medium">Bill Amt</th>
                        <th className="px-6 py-3 font-medium">Points Used</th>
                        <th className="px-6 py-3 font-medium">Points Earned</th>
                        <th className="px-6 py-3 font-medium text-right">Final Amt</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                    {transactions.map((t) => (
                        <tr key={t.id} className="hover:bg-gray-50">
                        <td className="px-6 py-3 font-mono text-xs text-gray-500">{t.billNo}</td>
                        <td className="px-6 py-3 font-medium text-gray-900">{t.customerName}</td>
                        <td className="px-6 py-3">₹{t.subTotal}</td>
                        <td className="px-6 py-3 text-red-600">{t.pointsRedeemed > 0 ? `-${t.pointsRedeemed}` : '-'}</td>
                        <td className="px-6 py-3 text-green-600">+{t.pointsEarned}</td>
                        <td className="px-6 py-3 text-right font-bold">₹{t.finalAmount}</td>
                        </tr>
                    ))}
                    {transactions.length === 0 && (
                        <tr>
                        <td colSpan={6} className="px-6 py-8 text-center text-gray-400">No transactions yet today.</td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </div>
        </>
      )}

      {activeTab === 'inventory' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-in fade-in duration-300">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <div className="flex items-center gap-2">
                    <Package className="text-indigo-600" size={20} />
                    <h3 className="font-bold text-gray-800">Product & Price Manager</h3>
                </div>
                <button 
                    onClick={() => setIsAdding(true)}
                    className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm"
                >
                    <Plus size={16} /> Add New Item
                </button>
            </div>

            {isAdding && (
                <div className="p-4 bg-indigo-50 border-b border-indigo-100 grid grid-cols-1 md:grid-cols-4 gap-4 items-end animate-in slide-in-from-top-2">
                    <div>
                        <label className="block text-xs font-bold text-indigo-800 mb-1">Item Name</label>
                        <input 
                            className="w-full px-3 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                            placeholder="e.g. Color Print" 
                            value={newProduct.name}
                            onChange={e => setNewProduct({...newProduct, name: e.target.value})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-indigo-800 mb-1">Price (₹)</label>
                        <input 
                            type="number" 
                            className="w-full px-3 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" 
                            placeholder="0" 
                            value={newProduct.price}
                            onChange={e => setNewProduct({...newProduct, price: Number(e.target.value)})}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-indigo-800 mb-1">Category</label>
                        <select 
                            className="w-full px-3 py-2 border border-indigo-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                            value={newProduct.category}
                            onChange={e => setNewProduct({...newProduct, category: e.target.value as any})}
                        >
                            <option value="general">General Item</option>
                            <option value="service">Service (Print/Xerox)</option>
                        </select>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleSaveNew} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-bold text-sm">Save</button>
                        <button onClick={() => setIsAdding(false)} className="px-3 bg-white border border-gray-300 hover:bg-gray-100 text-gray-600 rounded-lg"><X size={18}/></button>
                    </div>
                </div>
            )}

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-100 text-gray-600 uppercase text-xs tracking-wider">
                        <tr>
                            <th className="px-6 py-4">Item Name</th>
                            <th className="px-6 py-4">Category</th>
                            <th className="px-6 py-4">Price (₹)</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {products.map(p => (
                            <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-3">
                                    {editingId === p.id ? (
                                        <input 
                                            className="w-full px-2 py-1 border rounded bg-white"
                                            value={editProduct.name}
                                            onChange={e => setEditProduct({...editProduct, name: e.target.value})}
                                            autoFocus
                                        />
                                    ) : (
                                        <span className="font-bold text-gray-800">{p.name}</span>
                                    )}
                                </td>
                                <td className="px-6 py-3">
                                     {editingId === p.id ? (
                                        <select 
                                            className="w-full px-2 py-1 border rounded bg-white"
                                            value={editProduct.category}
                                            onChange={e => setEditProduct({...editProduct, category: e.target.value as any})}
                                        >
                                            <option value="general">General</option>
                                            <option value="service">Service</option>
                                        </select>
                                    ) : (
                                        <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${p.category === 'service' ? 'bg-blue-100 text-blue-700' : 'bg-gray-200 text-gray-700'}`}>
                                            {p.category}
                                        </span>
                                    )}
                                </td>
                                <td className="px-6 py-3">
                                    {editingId === p.id ? (
                                        <input 
                                            type="number"
                                            className="w-24 px-2 py-1 border rounded bg-white"
                                            value={editProduct.price}
                                            onChange={e => setEditProduct({...editProduct, price: Number(e.target.value)})}
                                        />
                                    ) : (
                                        <span className="text-gray-900 font-mono">₹{p.price}</span>
                                    )}
                                </td>
                                <td className="px-6 py-3 text-right flex justify-end gap-2">
                                    {editingId === p.id ? (
                                        <>
                                            <button onClick={saveEdit} className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"><Save size={16}/></button>
                                            <button onClick={() => setEditingId(null)} className="p-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors"><X size={16}/></button>
                                        </>
                                    ) : (
                                        <>
                                            <button onClick={() => startEdit(p)} className="p-2 hover:bg-indigo-50 text-indigo-600 rounded-lg transition-colors"><Edit2 size={16}/></button>
                                            <button onClick={() => onDeleteProduct(p.id)} className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors"><Trash2 size={16}/></button>
                                        </>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
      )}
      
      {activeTab === 'customers' && (
         <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-in fade-in duration-300">
             <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                 <h3 className="font-bold text-gray-800 flex items-center gap-2"><Users size={20} className="text-indigo-600"/> Customer Database</h3>
                 <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-gray-400" size={16}/>
                    <input 
                        className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        placeholder="Search name or mobile..."
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                    />
                 </div>
             </div>
             
             <table className="w-full text-left text-sm">
                <thead className="bg-gray-100 text-gray-600 uppercase text-xs tracking-wider">
                    <tr>
                        <th className="px-6 py-4">Customer Name</th>
                        <th className="px-6 py-4">Mobile</th>
                        <th className="px-6 py-4 text-center">Print Count</th>
                        <th className="px-6 py-4 text-center">Remaining (Next 1000)</th>
                        <th className="px-6 py-4 text-right">Action</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                    {customers.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.mobile.includes(searchTerm)).map(c => {
                        const remaining = calculateRemaining(c.printCount || 0);
                        return (
                            <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-3 font-bold text-gray-800">{c.name}</td>
                                <td className="px-6 py-3 font-mono text-gray-600">{c.mobile}</td>
                                <td className="px-6 py-3 text-center">
                                    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg font-bold text-xs">{c.printCount || 0} Pages</span>
                                </td>
                                <td className="px-6 py-3 text-center">
                                    <span className={`font-bold ${remaining < 100 ? 'text-orange-600' : 'text-gray-400'}`}>
                                        {remaining}
                                    </span>
                                </td>
                                <td className="px-6 py-3 text-right">
                                    {sentSmsId === c.id ? (
                                        <span className="text-xs text-green-600 font-bold flex items-center justify-end gap-1">
                                            <CheckCircle size={14}/> Sent
                                        </span>
                                    ) : (
                                        <button 
                                            onClick={() => sendReminder(c)}
                                            className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-bold transition-colors"
                                        >
                                            <MessageSquare size={14}/> Notify
                                        </button>
                                    )}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
             </table>
         </div>
      )}
    </div>
  );
};