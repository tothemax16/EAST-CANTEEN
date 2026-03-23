export interface User {
  id: string;
  username: string;
  password: string; // In a real app, this would be hashed
  role: 'admin';
}

export interface Product {
  id: string;
  name: string;
  category: 'Food' | 'Drink' | 'Stationery';
  price: number;
  stock: number;
  image: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Transaction {
  id: string;
  studentName: string;
  studentEmail: string;
  phoneNumber?: string;
  paymentMethod: 'Cash' | 'M-PESA';
  items: CartItem[];
  total: number;
  timestamp: string;
}
