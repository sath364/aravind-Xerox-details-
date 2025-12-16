export interface Product {
  id: string;
  name: string;
  price: number;
  category: 'general' | 'alcohol' | 'tobacco' | 'clearance' | 'service';
}

export interface CartItem extends Product {
  quantity: number;
  isFreeRedemption?: boolean; // New: Marks if this item is being paid for via Free Copies Wallet
}

export interface Customer {
  id: string;
  name: string;
  mobile: string;
  pointsBalance: number;
  printCount: number; // Tracks Total Lifetime Sheets
  freeCopiesAvailable: number; // Tracks Earned Free Copies (100 per 1000 sheets)
  tier: 'Silver' | 'Gold' | 'Platinum';
  visits: number;
}

export interface Transaction {
  id: string;
  billNo: string;
  date: string;
  customerName: string;
  items: CartItem[];
  subTotal: number;
  discount?: number;
  pointsRedeemed: number;
  redeemedValue: number;
  finalAmount: number;
  pointsEarned: number;
  balanceAfter: number;
  customerPrintCount?: number; // Snapshot of print count after this txn
  freeCopiesSnapshot?: number; // Snapshot of free copies wallet
  aiPoints?: number;
  aiReason?: string;
}

export interface PointRuleConfig {
  pointsPer100: number;
  bonusThreshold: number;
  bonusPoints: number;
  festivalBonus: number;
  redemptionRate: number;
  maxRedeemPercent: number;
  minRedeemPoints: number;
}