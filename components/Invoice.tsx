import React from 'react';
import { Transaction } from '../types';
import { Printer, Copy, Gift } from 'lucide-react';

interface InvoiceProps {
  transaction: Transaction;
  onClose: () => void;
}

export const Invoice: React.FC<InvoiceProps> = ({ transaction, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-lg shadow-2xl max-w-sm w-full overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Actions */}
        <div className="bg-slate-100 p-3 border-b flex justify-between items-center no-print">
          <span className="font-bold text-slate-700 flex items-center gap-2 text-sm">
            <Printer size={16} /> Print Preview
          </span>
          <button 
            onClick={onClose}
            className="text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded transition-colors"
          >
            CLOSE
          </button>
        </div>

        {/* K.B. ONLINE WORLD RECEIPT FORMAT */}
        <div className="p-8 overflow-y-auto font-mono text-sm leading-relaxed bg-white text-black">
          <div className="text-center mb-6">
            <h1 className="text-xl font-extrabold tracking-wider border-b-2 border-black inline-block pb-1 mb-2">K.B. ONLINE WORLD</h1>
            <p className="text-[10px] uppercase tracking-wide font-bold">Digital Seva • One Stop Services</p>
            <p className="text-[9px] mt-1 text-gray-600">Xerox | Online Apps | CCTV | Mobile Acc.</p>
            <p className="text-[10px] mt-1">CSC ID: 665583460014</p>
          </div>

          <div className="flex justify-between text-xs mb-1">
            <span>BILL NO : <strong>{transaction.billNo}</strong></span>
          </div>
          <div className="flex justify-between text-xs mb-4">
            <span>DATE    : {transaction.date}</span>
          </div>

          <div className="border-t border-black mb-2"></div>

          <table className="w-full text-left mb-2 text-xs">
            <thead>
              <tr className="uppercase">
                <th className="py-1">Item</th>
                <th className="py-1 text-center">Qty</th>
                <th className="py-1 text-right">Amt</th>
              </tr>
            </thead>
            <tbody>
              {transaction.items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1 pr-2 truncate max-w-[120px]">{item.name}</td>
                  <td className="py-1 text-center">{item.quantity}</td>
                  <td className="py-1 text-right">₹{item.price * item.quantity}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-black mb-2"></div>

          <div className="flex justify-between font-bold text-sm mb-1">
            <span>TOTAL AMOUNT</span>
            <span>₹{transaction.subTotal}</span>
          </div>

          {transaction.pointsRedeemed > 0 && (
            <div className="flex justify-between text-xs mb-1">
              <span>LOYALTY DISCOUNT ({transaction.pointsRedeemed} pts)</span>
              <span>-₹{transaction.redeemedValue}</span>
            </div>
          )}

          <div className="flex justify-between font-bold text-lg mt-3 pt-2 border-t-2 border-black border-dashed">
            <span>NET PAYABLE</span>
            <span>₹{transaction.finalAmount}</span>
          </div>

          {/* LOYALTY SECTION */}
          <div className="mt-6 pt-3 border-t border-gray-300">
            <p className="text-center font-bold text-xs uppercase mb-2 border border-black rounded p-1">Customer Rewards</p>
            
            <div className="grid grid-cols-2 gap-y-1 text-xs mb-4">
               <span>Points Earned:</span>
               <span className="text-right font-bold">+{transaction.pointsEarned}</span>
               
               {transaction.aiPoints && transaction.aiPoints > 0 && (
                   <>
                    <span className="italic pl-2">↳ Bonus Included:</span>
                    <span className="text-right italic">({transaction.aiPoints})</span>
                   </>
               )}

               <span className="mt-1 font-bold">WALLET BALANCE:</span>
               <span className="text-right font-bold mt-1 text-sm">{transaction.balanceAfter} Pts</span>
            </div>

            {/* ATTRACTIVE XEROX OFFER STATUS */}
            {transaction.customerPrintCount !== undefined && (
                <div className="mt-2 pt-2 border-t border-dashed border-gray-400">
                    <div className="border border-black rounded-lg p-2 bg-gray-50/50">
                        <div className="flex items-center gap-1 mb-2">
                             <Copy size={12} className="text-black"/> 
                             <span className="text-[10px] font-bold uppercase">Xerox Loyalty (A4)</span>
                        </div>
                        
                        <div className="flex justify-between items-center mb-2 px-1">
                             <div className="text-center">
                                <span className="text-[9px] text-gray-500 uppercase block leading-none mb-0.5">Total Taken</span>
                                <span className="font-bold text-sm">{transaction.customerPrintCount} <span className="text-[9px] font-normal">Pgs</span></span>
                             </div>
                             <div className="text-center">
                                <span className="text-[9px] text-gray-500 uppercase block leading-none mb-0.5">Free Wallet</span>
                                <span className="font-bold text-sm text-black">{transaction.freeCopiesSnapshot || 0} <span className="text-[9px] font-normal">Pgs</span></span>
                             </div>
                        </div>

                        {/* Calculation */}
                        {(() => {
                            const count = transaction.customerPrintCount || 0;
                            const remainder = count % 1000;
                            const remaining = remainder === 0 ? 0 : 1000 - remainder;
                            const progressPercent = (remainder / 1000) * 100;
                            const cycleText = `${remainder} / 1000`;

                            return (
                                <>
                                    <div className="flex justify-between text-[9px] mb-1 font-bold text-gray-500">
                                        <span>Cycle Progress</span>
                                        <span>{cycleText}</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden mb-2 border border-gray-300">
                                        <div 
                                            className="h-full bg-black transition-all"
                                            style={{ width: `${progressPercent}%` }}
                                        ></div>
                                    </div>
                                    
                                    <div className="bg-gray-200 p-1.5 rounded text-center">
                                        {remaining === 0 && count > 0 ? (
                                            <div className="flex items-center justify-center gap-1 font-bold text-[10px]">
                                                <Gift size={10} /> REWARD UNLOCKED!
                                            </div>
                                        ) : (
                                            <p className="text-[10px] leading-tight text-gray-800">
                                                Print <span className="font-extrabold bg-black text-white px-1 rounded">{remaining}</span> more pages to unlock <span className="font-bold uppercase">+100 FREE!</span>
                                            </p>
                                        )}
                                    </div>
                                </>
                            );
                        })()}
                    </div>
                </div>
            )}
          </div>

          <div className="mt-6 text-center text-[10px] space-y-1 opacity-80">
            <p>* Thank you for visiting K.B. Online World *</p>
            <p className="font-bold mt-3 text-xs">A.S Security System Partner</p>
          </div>
        </div>
        
        <div className="p-4 border-t no-print bg-slate-50">
            <button 
                onClick={() => window.print()}
                className="w-full bg-slate-900 hover:bg-black text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-colors uppercase tracking-widest text-xs"
            >
                <Printer size={16} /> Print Receipt
            </button>
        </div>
      </div>
    </div>
  );
};