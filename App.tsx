import React, { useState } from 'react';
import { LayoutGrid, ShoppingCart, LogOut, Store, UserCheck, Shield, Users, Package } from 'lucide-react';
import { POS } from './components/POS';
import { Dashboard } from './components/Dashboard';
import { CustomerPortal } from './components/CustomerPortal';
import { MOCK_CUSTOMERS, MOCK_TRANSACTIONS, MOCK_PRODUCTS } from './services/mockData';
import { Customer, Transaction, Product } from './types';

type ViewMode = 'landing' | 'staff' | 'customer';

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('landing');
  const [activeStaffTab, setActiveStaffTab] = useState<'pos' | 'dashboard' | 'products' | 'customers'>('pos');
  
  // "Database" State
  const [customers, setCustomers] = useState<Customer[]>(MOCK_CUSTOMERS);
  const [transactions, setTransactions] = useState<Transaction[]>(MOCK_TRANSACTIONS);
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS); // Lifted State for Dynamic Pricing

  // --- TRANSACTION HANDLERS ---
  const handleTransactionComplete = (txn: Transaction) => {
    setTransactions(prev => [txn, ...prev]);
  };

  // Handles updating Points AND Print Counts AND Free Copy Logic
  const handleUpdateCustomerStats = (customerId: string, newPointsBalance: number, sheetsToAdd: number, freeCopiesUsed: number) => {
    setCustomers(prev => prev.map(c => {
      if (c.id === customerId) {
          const oldTotal = c.printCount || 0;
          const newTotal = oldTotal + sheetsToAdd;
          
          // Calculate if they crossed a 1000 threshold
          // Example: Old 950, New 1050 -> Math.floor(0.95) = 0, Math.floor(1.05) = 1. Difference > 0.
          const oldMilestone = Math.floor(oldTotal / 1000);
          const newMilestone = Math.floor(newTotal / 1000);
          
          let earnedFreeCopies = 0;
          if (newMilestone > oldMilestone) {
              earnedFreeCopies = (newMilestone - oldMilestone) * 100; // 100 free copies per 1000 sheets
          }

          // Calculate new Free Copy Balance
          // Old Balance - Used + Earned
          const currentFree = c.freeCopiesAvailable || 0;
          const newFreeBalance = Math.max(0, currentFree - freeCopiesUsed + earnedFreeCopies);

          return { 
              ...c, 
              pointsBalance: newPointsBalance,
              printCount: newTotal,
              freeCopiesAvailable: newFreeBalance
          };
      }
      return c;
    }));
  };

  const handleRegisterCustomer = (name: string, mobile: string) => {
    const newCustomer: Customer = {
      id: `C${Date.now()}`,
      name: name,
      mobile: mobile,
      pointsBalance: 0, // Start from 0 for fresh tracking
      printCount: 0,
      freeCopiesAvailable: 0,
      tier: 'Silver',
      visits: 0
    };
    setCustomers(prev => [...prev, newCustomer]);
    return newCustomer;
  };

  // --- PRODUCT MANAGEMENT HANDLERS (OWNER CONTROLS) ---
  const handleAddProduct = (newProduct: Product) => {
    setProducts(prev => [...prev, newProduct]);
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProduct.id ? updatedProduct : p));
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
  };

  // --- LANDING SCREEN (Digital Storefront) ---
  if (viewMode === 'landing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 flex items-center justify-center p-4 lg:p-12 relative overflow-hidden font-sans">
        
        {/* Abstract Background Shapes */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-500/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[100px]"></div>

        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-12 z-10 items-center">
            
            {/* Left: Branding & Services */}
            <div className="text-white space-y-8 animate-in slide-in-from-left duration-700">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-yellow-400/20 text-yellow-300 text-xs font-bold border border-yellow-400/30 mb-4">
                        <Store size={14} /> One Stop Digital Services
                    </div>
                    <h1 className="text-5xl lg:text-7xl font-extrabold tracking-tight leading-none mb-4">
                        K.B. <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">Online World</span>
                    </h1>
                    <p className="text-xl text-slate-300 max-w-md leading-relaxed">
                        Digital Seva, Printing, and Tech Solutions center. Your trusted partner for online applications and security systems.
                    </p>
                </div>
                
                {/* Dynamic Service Preview (Top 4) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                   {products.slice(0, 4).map(p => (
                    <div key={p.id} className="bg-white/5 border border-white/10 p-4 rounded-xl flex items-start gap-3 hover:bg-white/10 transition-colors">
                        <div className="bg-indigo-500/20 p-2 rounded-lg text-indigo-300 font-bold">₹{p.price}</div>
                        <div>
                            <h3 className="font-bold text-sm text-white">{p.name}</h3>
                            <p className="text-xs text-slate-400 uppercase tracking-wider">{p.category}</p>
                        </div>
                    </div>
                   ))}
                </div>
            </div>

            {/* Right: Login Actions */}
            <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-8 rounded-3xl shadow-2xl animate-in slide-in-from-right duration-700">
                <h2 className="text-2xl font-bold text-white mb-6 text-center">Select Login Portal</h2>
                
                <div className="space-y-4">
                    <button 
                        onClick={() => setViewMode('staff')}
                        className="w-full group bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 p-1 rounded-2xl transition-all shadow-lg shadow-indigo-500/25"
                    >
                        <div className="bg-slate-900/50 h-full w-full rounded-xl p-6 flex items-center justify-between group-hover:bg-transparent transition-all">
                            <div className="text-left">
                                <h3 className="text-lg font-bold text-white">Owner / Staff Login</h3>
                                <p className="text-sm text-indigo-200">Manage Prices & Billing</p>
                            </div>
                            <div className="bg-white/20 p-3 rounded-full text-white">
                                <Store size={24} />
                            </div>
                        </div>
                    </button>

                    <button 
                        onClick={() => setViewMode('customer')}
                        className="w-full group bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 p-1 rounded-2xl transition-all shadow-lg shadow-teal-500/25"
                    >
                        <div className="bg-slate-900/50 h-full w-full rounded-xl p-6 flex items-center justify-between group-hover:bg-transparent transition-all">
                            <div className="text-left">
                                <h3 className="text-lg font-bold text-white">Customer Login</h3>
                                <p className="text-sm text-teal-200">Check Points & History</p>
                            </div>
                            <div className="bg-white/20 p-3 rounded-full text-white">
                                <UserCheck size={24} />
                            </div>
                        </div>
                    </button>
                </div>

                <div className="mt-8 pt-6 border-t border-white/10 text-center">
                    <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold">Authorized Partner</p>
                    <div className="flex items-center justify-center gap-2 mt-2 text-white font-bold text-sm">
                        <Shield size={16} className="text-red-400"/> A.S Security System
                    </div>
                </div>
            </div>
        </div>
      </div>
    );
  }

  // --- CUSTOMER PORTAL MODE ---
  if (viewMode === 'customer') {
    return (
        <CustomerPortal 
            customers={customers}
            transactions={transactions}
            onRegister={handleRegisterCustomer}
            onBack={() => setViewMode('landing')}
        />
    );
  }

  // --- STAFF MODE (POS) ---
  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      
      {/* Sidebar Navigation */}
      <aside className="w-20 lg:w-64 bg-slate-900 text-white flex flex-col z-20 shadow-xl transition-all">
        <div className="p-4 lg:p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white font-bold shrink-0 shadow-lg">KB</div>
          <div className="hidden lg:block">
            <span className="text-lg font-bold tracking-tight block leading-tight">K.B. Online</span>
            <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">POS System</span>
          </div>
        </div>

        <nav className="flex-1 p-2 lg:p-4 space-y-2">
          <button 
            onClick={() => setActiveStaffTab('pos')}
            className={`w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-xl transition-all font-medium ${activeStaffTab === 'pos' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <ShoppingCart size={22} />
            <span className="hidden lg:block">New Bill</span>
          </button>

          <button 
            onClick={() => setActiveStaffTab('dashboard')}
            className={`w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-xl transition-all font-medium ${activeStaffTab === 'dashboard' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <LayoutGrid size={22} />
            <span className="hidden lg:block">Owner Dashboard</span>
          </button>

          {/* New Sidebar Items */}
          <button 
            onClick={() => setActiveStaffTab('products')}
            className={`w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-xl transition-all font-medium ${activeStaffTab === 'products' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Package size={22} />
            <span className="hidden lg:block">Product Manager</span>
          </button>

          <button 
            onClick={() => setActiveStaffTab('customers')}
            className={`w-full flex items-center gap-3 px-3 lg:px-4 py-3 rounded-xl transition-all font-medium ${activeStaffTab === 'customers' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <Users size={22} />
            <span className="hidden lg:block">Customer List</span>
          </button>
        </nav>

        <div className="p-2 lg:p-4 border-t border-slate-800">
            <div className="flex items-center gap-3 px-2 lg:px-4 py-3 hover:bg-red-500/10 hover:text-red-400 rounded-xl cursor-pointer transition-colors group" onClick={() => setViewMode('landing')}>
                <LogOut size={20} className="text-slate-500 group-hover:text-red-400"/>
                <span className="hidden lg:block text-sm font-bold text-slate-400 group-hover:text-red-400">Logout</span>
            </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden bg-slate-100/50">
        {activeStaffTab === 'pos' && (
            <POS 
                customers={customers} 
                products={products}
                transactions={transactions}
                onTransactionComplete={handleTransactionComplete}
                onUpdateCustomerPoints={handleUpdateCustomerStats}
                onRegisterCustomer={handleRegisterCustomer}
            />
        )}
        {activeStaffTab !== 'pos' && (
            <div className="h-full overflow-y-auto">
                <Dashboard 
                    customers={customers} 
                    transactions={transactions} 
                    products={products}
                    onAddProduct={handleAddProduct}
                    onUpdateProduct={handleUpdateProduct}
                    onDeleteProduct={handleDeleteProduct}
                    initialTab={activeStaffTab === 'dashboard' ? 'overview' : (activeStaffTab === 'products' ? 'inventory' : 'customers')}
                />
            </div>
        )}
      </main>

    </div>
  );
}

export default App;