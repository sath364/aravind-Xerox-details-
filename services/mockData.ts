import { Customer, Product, Transaction } from '../types';

export const MOCK_CUSTOMERS: Customer[] = [];

export const MOCK_PRODUCTS: Product[] = [
  // Digital Seva / Services
  { id: 'S_XEROX', name: 'Xerox / Photocopy (A4)', price: 2, category: 'service' },
  { id: 'S_PRINT_COL', name: 'Color Printout (A4)', price: 10, category: 'service' },
  { id: 'S_LAM', name: 'Lamination (Certificate)', price: 40, category: 'service' },
  { id: 'S_APP_PAN', name: 'New PAN Card Appl.', price: 250, category: 'service' },
  { id: 'S_APP_AAD', name: 'Aadhaar Correction', price: 150, category: 'service' },
  { id: 'S_INS', name: 'Bike Insurance Payment', price: 50, category: 'service' },
  { id: 'S_TNEB', name: 'EB Bill Payment', price: 20, category: 'service' },
  
  // Mobile Accessories
  { id: 'M_TEMP', name: 'Tempered Glass 11D', price: 150, category: 'general' },
  { id: 'M_COVER', name: 'Mobile Back Cover (Fancy)', price: 250, category: 'general' },
  { id: 'M_CABLE', name: 'Type-C Fast Cable', price: 350, category: 'general' },
  { id: 'M_EAR', name: 'Wired Earphones (Base)', price: 120, category: 'general' },
  
  // CCTV / RO / Inverter
  { id: 'H_CCTV', name: 'CP Plus Dome Camera', price: 2400, category: 'general' },
  { id: 'H_DVR', name: '4CH DVR Setup', price: 4500, category: 'general' },
  { id: 'H_RO_FIL', name: 'RO Filter Kit Change', price: 850, category: 'service' },
  { id: 'H_INV_BAT', name: 'Inverter Battery (150Ah)', price: 14500, category: 'general' },
];

export const MOCK_TRANSACTIONS: Transaction[] = [];