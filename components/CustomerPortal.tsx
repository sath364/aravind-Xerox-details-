import React, { useState } from 'react';
import { Customer, Transaction } from '../types';
import { Smartphone, LogIn, History, LogOut, Receipt, Lock, MessageSquare, X, ArrowLeft, UserPlus, Gift, ChevronRight } from 'lucide-react';
import { Invoice } from './Invoice';

interface CustomerPortalProps {
  customers: Customer[];
  transactions: Transaction[];
  onBack: () => void;
  onRegister: (name: string, mobile: string) => Customer;
}

// Simulated SMS Notification Component
const FakeSMSNotification: React.FC<{ message: string; onClose: () => void }> = ({ message, onClose }) => (
  <div className="fixed top-6 right-6 z-[100] bg-zinc-900/95 text-white p-4 rounded-2xl shadow-2xl max-w-xs animate-in slide-in-from-right-full duration-500 border border-zinc-800 backdrop-blur-md">
    <div className="flex items-start gap-3">
      <div className="bg-green-500 rounded-full p-2 shrink-0">
        <MessageSquare size={16} className="text-white fill-white" />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-bold text-xs text-zinc-400 uppercase tracking-wider mb-1">Messages • Now</h4>
        <p className="text-sm font-medium leading-relaxed">{message}</p>
      </div>
      <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
        <X size={16} />
      </button>
    </div>
  </div>
);

export const CustomerPortal: React.FC<CustomerPortalProps> = ({ customers, transactions, onBack, onRegister }) => {
  // Login State
  const [isRegistering, setIsRegistering] = useState(false);
  const [step, setStep] = useState<'MOBILE' | 'OTP'>('MOBILE');
  
  // Form Data
  const [mobileNumber, setMobileNumber] = useState('');
  const [fullName, setFullName] = useState(''); // Only for registration
  const [otp, setOtp] = useState(''); 
  const [enteredOtp, setEnteredOtp] = useState(''); 
  
  const [loggedInCustomer, setLoggedInCustomer] = useState<Customer | null>(null);
  
  // UI State
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showFakeSms, setShowFakeSms] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Transaction | null>(null);

  // Filter transactions for this specific customer
  const myTransactions = loggedInCustomer 
    ? transactions.filter(t => t.customerName === loggedInCustomer.name) 
    : [];

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Simulate API delay
    setTimeout(() => {
        const found = customers.find(c => c.mobile === mobileNumber);
        
        // LOGIC CHECK
        if (isRegistering && found) {
            setError("This mobile number is already registered. Please Login.");
            setIsLoading(false);
            return;
        }
        if (!isRegistering && !found) {
             setError("Mobile number not found. Please Register first.");
             setIsLoading(false);
             return;
        }

        // Generate Random 4-digit OTP
        const newOtp = Math.floor(1000 + Math.random() * 9000).toString();
        setOtp(newOtp);
        setStep('OTP');
        setIsLoading(false);
        
        // Show Fake SMS
        setTimeout(() => setShowFakeSms(true), 1500);
        
    }, 800);
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (enteredOtp === otp) {
        setIsLoading(true);
        setTimeout(() => {
            if (isRegistering) {
                // Register new user
                const newCustomer = onRegister(fullName, mobileNumber);
                setLoggedInCustomer(newCustomer);
            } else {
                // Login existing user
                const found = customers.find(c => c.mobile === mobileNumber);
                setLoggedInCustomer(found || null);
            }
            setIsLoading(false);
            setShowFakeSms(false);
        }, 800);
    } else {
        setError('Incorrect OTP. Please check the message sent to your mobile.');
    }
  };

  const toggleMode = () => {
    setIsRegistering(!isRegistering);
    setStep('MOBILE');
    setError('');
    setMobileNumber('');
    setFullName('');
  };

  const handleLogout = () => {
    setLoggedInCustomer(null);
    setMobileNumber('');
    setFullName('');
    setEnteredOtp('');
    setOtp('');
    setStep('MOBILE');
    setError('');
    setShowFakeSms(false);
    setIsRegistering(false);
  };

  // --- LOGIN / REGISTER VIEW ---
  if (!loggedInCustomer) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 relative overflow-hidden">
        
        {/* Fake SMS Notification */}
        {showFakeSms && (
            <FakeSMSNotification 
                message={`XYZ SHOP: Your ${isRegistering ? 'verification' : 'login'} OTP is ${otp}. Valid for 5 mins.`} 
                onClose={() => setShowFakeSms(false)}
            />
        )}

        <button onClick={onBack} className="absolute top-6 left-6 text-gray-500 hover:text-gray-800 font-medium text-sm flex items-center gap-1 transition-colors">
          <ArrowLeft size={16} /> Back to Main
        </button>
        
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden relative z-10">
          <div className={`p-8 text-center relative overflow-hidden transition-colors duration-500 ${isRegistering ? 'bg-purple-600' : 'bg-indigo-600'}`}>
            {/* Background Pattern */}
            <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent"></div>
            
            <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-white shadow-inner backdrop-blur-sm border border-white/20">
              {step === 'OTP' ? <Lock size={32} /> : (isRegistering ? <UserPlus size={32} /> : <Smartphone size={32} />)}
            </div>
            <h2 className="text-2xl font-bold text-white relative z-10">
                {isRegistering ? 'Create Account' : 'Customer Login'}
            </h2>
            <p className="text-white/80 mt-2 text-sm relative z-10">
                {step === 'MOBILE' 
                    ? (isRegistering ? 'Join now & get 50 Bonus Points!' : 'Access your loyalty rewards') 
                    : 'Enter verification code'}
            </p>
          </div>
          
          <div className="p-8">
            {step === 'MOBILE' ? (
                // STEP 1: MOBILE ENTRY
                <form onSubmit={handleSendOtp} className="space-y-5">
                
                {isRegistering && (
                    <div className="animate-in slide-in-from-top-4 duration-300">
                        <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                        <input 
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Enter your name"
                            className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-lg"
                            required
                        />
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Mobile Number</label>
                    <div className="relative">
                        <span className="absolute left-4 top-3.5 text-gray-400 font-medium text-lg">+91</span>
                        <input 
                        type="tel"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))} // Only numbers
                        placeholder="98765 43210"
                        className={`w-full pl-14 pr-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:border-indigo-500 text-lg tracking-widest font-medium ${isRegistering ? 'focus:ring-purple-500' : 'focus:ring-indigo-500'}`}
                        maxLength={10}
                        required
                        />
                    </div>
                </div>
                
                {error && <p className="text-red-500 text-sm text-center bg-red-50 p-3 rounded-lg flex items-center justify-center gap-2"><X size={14}/>{error}</p>}
                
                <button 
                    type="submit"
                    disabled={isLoading || mobileNumber.length < 10}
                    className={`w-full text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg disabled:bg-gray-300 disabled:cursor-not-allowed ${isRegistering ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-500/30' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/30'}`}
                >
                    {isLoading ? 'Processing...' : (isRegistering ? 'Send OTP & Register' : 'Get Login OTP')}
                    {!isLoading && <ChevronRight size={20} />}
                </button>

                <div className="pt-2 text-center">
                    <button type="button" onClick={toggleMode} className="text-sm font-medium text-gray-600 hover:text-gray-900 underline underline-offset-4">
                        {isRegistering ? 'Already have an account? Login' : 'New Customer? Register Now'}
                    </button>
                </div>
                </form>
            ) : (
                // STEP 2: OTP ENTRY
                <form onSubmit={handleVerifyOtp} className="space-y-6 animate-in slide-in-from-right-8 duration-300">
                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <label className="block text-sm font-medium text-gray-700">One-Time Password</label>
                            <button type="button" onClick={() => setStep('MOBILE')} className="text-xs text-indigo-600 font-medium hover:underline">Change Number</button>
                        </div>
                        <input 
                        type="text"
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••"
                        className={`w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 text-2xl tracking-[0.5em] text-center font-bold ${isRegistering ? 'focus:ring-purple-500 focus:border-purple-500' : 'focus:ring-indigo-500 focus:border-indigo-500'}`}
                        maxLength={4}
                        autoFocus
                        />
                    </div>

                    {error && <p className="text-red-500 text-sm text-center bg-red-50 p-3 rounded-lg flex items-center justify-center gap-2"><X size={14}/>{error}</p>}

                    <button 
                        type="submit"
                        disabled={isLoading || enteredOtp.length < 4}
                        className={`w-full text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg disabled:bg-gray-300 disabled:cursor-not-allowed ${isRegistering ? 'bg-purple-600 hover:bg-purple-700 shadow-purple-500/30' : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-500/30'}`}
                    >
                        {isLoading ? 'Verifying...' : 'Verify & Enter'}
                        {!isLoading && <LogIn size={20} />}
                    </button>
                </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- DASHBOARD VIEW ---
  return (
    <div className="min-h-screen bg-gray-100 flex justify-center">
      <div className="w-full max-w-md bg-white min-h-screen shadow-2xl flex flex-col relative">
        
        {/* Header */}
        <div className="bg-indigo-700 text-white p-6 rounded-b-3xl shadow-lg z-10">
          <div className="flex justify-between items-start mb-6">
            <div>
              <p className="text-indigo-200 text-xs uppercase tracking-wider font-bold">Welcome Back</p>
              <h1 className="text-2xl font-bold">{loggedInCustomer.name}</h1>
            </div>
            <button onClick={handleLogout} className="p-2 bg-indigo-600 rounded-lg hover:bg-indigo-500 transition-colors">
              <LogOut size={18} />
            </button>
          </div>

          {/* Points Card */}
          <div className="bg-gradient-to-r from-amber-400 to-orange-500 rounded-2xl p-6 shadow-lg text-white relative overflow-hidden group hover:scale-[1.02] transition-transform">
            <div className="absolute -right-4 -top-4 bg-white/20 w-24 h-24 rounded-full blur-xl"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-amber-100 text-xs font-bold uppercase mb-1">Available Balance</p>
                  <p className="text-4xl font-bold">{loggedInCustomer.pointsBalance}</p>
                </div>
                <div className="bg-black/20 px-3 py-1 rounded-full text-xs font-bold border border-white/20 backdrop-blur-sm">
                  {loggedInCustomer.tier} MEMBER
                </div>
              </div>
              <p className="mt-4 text-xs text-amber-50 opacity-90">Value: ₹{loggedInCustomer.pointsBalance} (Redeemable at store)</p>
            </div>
          </div>
          
          {/* Sign Up Bonus Alert (Only if new user and has 50 points exactly - simple check for demo) */}
          {loggedInCustomer.pointsBalance === 50 && loggedInCustomer.visits === 0 && (
              <div className="mt-4 bg-indigo-800/50 backdrop-blur border border-indigo-400/30 p-3 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
                  <div className="bg-yellow-400 text-yellow-900 p-1.5 rounded-full">
                      <Gift size={16} />
                  </div>
                  <div className="text-sm">
                      <span className="font-bold text-yellow-300">Welcome Bonus!</span>
                      <p className="text-indigo-100 text-xs">You got 50 points for joining.</p>
                  </div>
              </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-6 -mt-4 z-0 overflow-y-auto">
          <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
            <History size={18} className="text-indigo-600"/> Transaction History
          </h3>

          <div className="space-y-4">
            {myTransactions.length === 0 ? (
              <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-200 flex flex-col items-center">
                <Receipt size={32} className="mb-2 opacity-20"/>
                <p className="font-medium">No transactions yet.</p>
                <p className="text-xs mt-1">Visit the store to earn points!</p>
              </div>
            ) : (
              myTransactions.map(txn => (
                <div key={txn.id} className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-bold text-gray-800">Bill #{txn.billNo}</p>
                      <p className="text-xs text-gray-500">{txn.date}</p>
                    </div>
                    <span className="font-bold text-gray-900">₹{txn.finalAmount}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs bg-gray-50 p-2 rounded-lg mt-2">
                    {txn.pointsRedeemed > 0 && (
                      <span className="text-red-600 font-medium">Used {txn.pointsRedeemed} pts</span>
                    )}
                    {txn.pointsEarned > 0 && (
                      <span className="text-green-600 font-medium">Earned +{txn.pointsEarned} pts</span>
                    )}
                    {txn.pointsEarned === 0 && txn.pointsRedeemed === 0 && (
                      <span className="text-gray-400">No points activity</span>
                    )}
                  </div>

                  <button 
                    onClick={() => setSelectedInvoice(txn)}
                    className="w-full mt-3 py-2 text-indigo-600 text-xs font-bold border border-indigo-100 rounded hover:bg-indigo-50 flex items-center justify-center gap-2"
                  >
                    <Receipt size={14} /> View Digital Copy
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Invoice Modal for "Xerox Copy" */}
      {selectedInvoice && (
        <Invoice 
          transaction={selectedInvoice} 
          onClose={() => setSelectedInvoice(null)} 
        />
      )}
    </div>
  );
};