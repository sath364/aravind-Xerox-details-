import React from 'react';
import { Gift, XCircle, CheckCircle } from 'lucide-react';

interface CustomerApprovalProps {
  billAmount: number;
  availablePoints: number;
  maxRedeemable: number;
  onApprove: () => void;
  onDecline: () => void;
}

export const CustomerApproval: React.FC<CustomerApprovalProps> = ({
  billAmount,
  availablePoints,
  maxRedeemable,
  onApprove,
  onDecline
}) => {
  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden transform transition-all scale-100">
        
        {/* Header - Simulating a Customer Facing Screen */}
        <div className="bg-indigo-600 p-6 text-white text-center">
          <h2 className="text-2xl font-bold mb-1">Customer Approval Required</h2>
          <p className="opacity-90">Please confirm on the tablet</p>
        </div>

        <div className="p-8">
            <div className="flex justify-between items-end mb-6 border-b pb-4">
                <div>
                    <p className="text-gray-500 text-sm font-medium uppercase tracking-wide">Total Bill Amount</p>
                    <p className="text-4xl font-bold text-gray-900">₹{billAmount.toLocaleString()}</p>
                </div>
                <div className="text-right">
                    <p className="text-gray-500 text-sm font-medium uppercase tracking-wide">Your Points</p>
                    <p className="text-2xl font-bold text-indigo-600">{availablePoints} pts</p>
                </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-5 mb-8 flex items-start gap-4">
                <div className="bg-green-100 p-2 rounded-full text-green-600">
                    <Gift size={24} />
                </div>
                <div>
                    <h3 className="font-bold text-green-900 text-lg">Use Points & Save Money?</h3>
                    <p className="text-green-800">
                        You can redeem <span className="font-bold">{maxRedeemable} points</span> to save <span className="font-bold">₹{maxRedeemable}</span> instantly on this bill.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <button 
                    onClick={onDecline}
                    className="flex flex-col items-center justify-center p-6 border-2 border-gray-200 rounded-xl hover:bg-gray-50 hover:border-gray-300 transition-all group"
                >
                    <XCircle size={32} className="text-gray-400 group-hover:text-gray-600 mb-2" />
                    <span className="font-bold text-gray-600 text-lg">NO, Skip</span>
                    <span className="text-xs text-gray-400">Save points for later</span>
                </button>

                <button 
                    onClick={onApprove}
                    className="flex flex-col items-center justify-center p-6 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-lg hover:shadow-xl transition-all group"
                >
                    <CheckCircle size={32} className="mb-2" />
                    <span className="font-bold text-lg">YES, Redeem ₹{maxRedeemable}</span>
                    <span className="text-xs opacity-80">Pay only ₹{(billAmount - maxRedeemable).toLocaleString()}</span>
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};