import React, { useState, useEffect } from 'react';
import { Product, CartItem, Transaction, User } from './types';
import { INITIAL_PRODUCTS } from './mockData';
import Catalog from './components/Catalog';
import Dashboard from './components/Dashboard';
import Transactions from './components/Transactions';
import Cart from './components/Cart';
import Login from './components/Login';
import { LayoutDashboard, ShoppingBag, History, ShoppingCart, LogOut } from 'lucide-react';

type View = 'catalog' | 'admin' | 'transactions';

const DEFAULT_ADMIN: User = {
  id: 'admin-1',
  username: 'admin',
  password: 'password123',
  role: 'admin'
};

export default function App() {
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [users, setUsers] = useState<User[]>([DEFAULT_ADMIN]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<View>('catalog');
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Persistence (Mock)
  useEffect(() => {
    const savedProducts = localStorage.getItem('ec_products');
    const savedTransactions = localStorage.getItem('ec_transactions');
    const savedUsers = localStorage.getItem('ec_users');
    const savedUser = localStorage.getItem('ec_current_user');
    
    if (savedProducts) setProducts(JSON.parse(savedProducts));
    if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    if (savedUsers) setUsers(JSON.parse(savedUsers));
    if (savedUser) setCurrentUser(JSON.parse(savedUser));
  }, []);

  useEffect(() => {
    localStorage.setItem('ec_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('ec_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('ec_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('ec_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('ec_current_user');
    }
  }, [currentUser]);

  // Auth Handlers
  const handleLogin = (username: string, password: string): boolean => {
    const user = users.find(u => u.username === username && u.password === password);
    if (user) {
      setCurrentUser(user);
      return true;
    }
    return false;
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('catalog');
  };

  // User Handlers
  const handleAddUser = (userData: Omit<User, 'id'>) => {
    const newUser: User = {
      ...userData,
      id: Math.random().toString(36).substr(2, 9)
    };
    setUsers([...users, newUser]);
  };

  const handleDeleteUser = (id: string) => {
    if (users.length <= 1) return;
    setUsers(users.filter(u => u.id !== id));
  };

  // Product Handlers
  const handleAddProduct = (newProduct: Omit<Product, 'id'>) => {
    const product: Product = {
      ...newProduct,
      id: Math.random().toString(36).substr(2, 9)
    };
    setProducts([...products, product]);
  };

  const handleUpdateProduct = (updatedProduct: Product) => {
    setProducts(products.map(p => p.id === updatedProduct.id ? updatedProduct : p));
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(products.filter(p => p.id !== id));
  };

  // Cart Handlers
  const handleAddToCart = (product: Product) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => 
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  };

  const handleUpdateCartQuantity = (id: string, delta: number) => {
    setCartItems(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        // Check stock limit
        const product = products.find(p => p.id === id);
        if (product && newQty > product.stock) return item;
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const handleRemoveFromCart = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const handleCheckout = (transaction: Transaction) => {
    // Update stock
    setProducts(prev => prev.map(p => {
      const cartItem = transaction.items.find(item => item.id === p.id);
      if (cartItem) {
        return { ...p, stock: p.stock - cartItem.quantity };
      }
      return p;
    }));

    setTransactions([transaction, ...transactions]);
    setCartItems([]);
  };

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-[#FFFFFF] flex flex-col font-sans">
      {/* Navigation */}
      <nav className="bg-[#000080] text-white sticky top-0 z-40 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('catalog')}>
              <img 
                src="https://storage.googleapis.com/static.antigravity.ai/f339d78e-e0da-4469-a602-1ee0b47b7d5a/12674e14-6330-4965-9856-11f874251098.png" 
                alt="EAST Logo" 
                className="w-10 h-10 object-contain"
                referrerPolicy="no-referrer"
              />
              <span className="text-xl font-bold tracking-tight hidden sm:block">EAST CANTEEN</span>
            </div>

            <div className="flex items-center gap-1 sm:gap-4">
              <button
                onClick={() => setCurrentView('catalog')}
                className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                  currentView === 'catalog' ? 'bg-white/20' : 'hover:bg-white/10'
                }`}
              >
                <ShoppingBag size={20} className="sm:mr-2" />
                <span className="hidden sm:block font-medium">Catalog</span>
              </button>
              
              <button
                onClick={() => setCurrentView('admin')}
                className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                  currentView === 'admin' ? 'bg-white/20' : 'hover:bg-white/10'
                }`}
              >
                <LayoutDashboard size={20} className="sm:mr-2" />
                <span className="hidden sm:block font-medium">Admin</span>
              </button>

              <button
                onClick={() => setCurrentView('transactions')}
                className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                  currentView === 'transactions' ? 'bg-white/20' : 'hover:bg-white/10'
                }`}
              >
                <History size={20} className="sm:mr-2" />
                <span className="hidden sm:block font-medium">History</span>
              </button>

              <div className="w-px h-8 bg-white/20 mx-1 hidden sm:block"></div>

              <div className="flex items-center gap-2 ml-2">
                <div className="hidden md:block text-right">
                  <p className="text-xs font-semibold text-blue-200">Logged in as</p>
                  <p className="text-sm font-bold">{currentUser.username}</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 hover:bg-red-500/20 text-red-100 rounded-lg transition-colors"
                  title="Logout"
                >
                  <LogOut size={20} />
                </button>
              </div>

              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 hover:bg-white/10 rounded-full transition-colors ml-2"
              >
                <ShoppingCart size={24} />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#FF8C00] text-white text-[10px] font-bold w-5 h-5 flex items-center justify-center rounded-full border-2 border-[#000080]">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'catalog' && (
          <Catalog products={products} onAddToCart={handleAddToCart} />
        )}
        {currentView === 'admin' && (
          <Dashboard 
            products={products} 
            users={users}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
            onAddUser={handleAddUser}
            onDeleteUser={handleDeleteUser}
          />
        )}
        {currentView === 'transactions' && (
          <Transactions transactions={transactions} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-gray-50 border-t border-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-gray-400 text-sm">
            © {new Date().getFullYear()} East Canteen POS System. Modern Academic Solutions.
          </p>
        </div>
      </footer>

      {/* Side Cart */}
      <Cart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={handleCheckout}
      />
    </div>
  );
}
