import React, { useState } from 'react';
import { CartItem, Transaction } from '../types';
import { X, ShoppingCart, Trash2, Mail, User, CreditCard, CheckCircle, Phone, Smartphone, Banknote, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onCheckout: (transaction: Transaction) => void;
}

const Cart: React.FC<CartProps> = ({ isOpen, onClose, items, onUpdateQuantity, onRemoveItem, onCheckout }) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'mpesa-prompt' | 'success'>('cart');
  const [studentInfo, setStudentInfo] = useState({ name: '', email: '', phone: '' });
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'M-PESA'>('Cash');
  const [mpesaStage, setMpesaStage] = useState<'idle' | 'sending' | 'waiting' | 'confirmed'>('idle');

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = subtotal * 0.05;
  const total = subtotal + tax;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (paymentMethod === 'M-PESA') {
      setStep('mpesa-prompt');
      setMpesaStage('sending');
      
      // Simulate API call to Safaricom Daraja API
      setTimeout(() => {
        setMpesaStage('waiting');
      }, 2000);
    } else {
      completeTransaction();
    }
  };

  const simulateMpesaSuccess = () => {
    setMpesaStage('confirmed');
    setTimeout(() => {
      completeTransaction();
    }, 1500);
  };

  const completeTransaction = () => {
    const transaction: Transaction = {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      studentName: studentInfo.name,
      studentEmail: studentInfo.email,
      phoneNumber: studentInfo.phone,
      paymentMethod: paymentMethod,
      items: [...items],
      total: total,
      timestamp: new Date().toISOString()
    };

    onCheckout(transaction);
    setStep('success');
    setMpesaStage('idle');
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#000080', '#FF8C00', '#FFFFFF']
    });
  };

  const generateReceipt = (transaction: Transaction) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(0, 0, 128); // Navy Blue
    doc.text('EAST CANTEEN', 105, 20, { align: 'center' });
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text('University Campus, Block A', 105, 28, { align: 'center' });
    doc.text('Official Digital Receipt', 105, 33, { align: 'center' });
    
    // Transaction Details
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Receipt ID: ${transaction.id}`, 20, 45);
    doc.text(`Date: ${new Date(transaction.timestamp).toLocaleString()}`, 20, 52);
    doc.text(`Student: ${transaction.studentName}`, 20, 59);
    doc.text(`Email: ${transaction.studentEmail}`, 20, 66);
    doc.text(`Payment: ${transaction.paymentMethod}${transaction.phoneNumber ? ` (${transaction.phoneNumber})` : ''}`, 20, 73);
    
    // Table
    const tableData = transaction.items.map(item => [
      item.name,
      item.quantity.toString(),
      `KSh ${item.price.toLocaleString()}`,
      `KSh ${(item.price * item.quantity).toLocaleString()}`
    ]);
    
    (doc as any).autoTable({
      startY: 80,
      head: [['Item', 'Qty', 'Price', 'Total']],
      body: tableData,
      theme: 'striped',
      headStyles: { fillStyle: [0, 0, 128] }
    });
    
    const finalY = (doc as any).lastAutoTable.finalY + 10;
    
    doc.text(`Subtotal: KSh ${(transaction.total / 1.05).toLocaleString()}`, 140, finalY);
    doc.text(`Tax (5%): KSh ${(transaction.total - (transaction.total / 1.05)).toLocaleString()}`, 140, finalY + 7);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`Total Paid: KSh ${transaction.total.toLocaleString()}`, 140, finalY + 16);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Thank you for dining at East Canteen!', 105, finalY + 30, { align: 'center' });
    
    doc.save(`Receipt_${transaction.id}.pdf`);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex justify-end">
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-[#000080] text-white">
          <div className="flex items-center gap-2">
            <ShoppingCart size={24} />
            <h2 className="text-xl font-bold">Your Tray</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <div className="flex-grow overflow-y-auto p-6">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400">
                  <ShoppingCart size={64} className="mb-4 opacity-20" />
                  <p className="text-lg">Your tray is empty</p>
                  <button onClick={onClose} className="mt-4 text-[#000080] font-semibold">Start Shopping</button>
                </div>
              ) : (
                <div className="space-y-6">
                  {items.map(item => (
                    <div key={item.id} className="flex gap-4 group">
                      <img src={item.image} alt="" className="w-20 h-20 rounded-lg object-cover" referrerPolicy="no-referrer" />
                      <div className="flex-grow">
                        <div className="flex justify-between">
                          <h4 className="font-semibold text-gray-900">{item.name}</h4>
                          <button onClick={() => onRemoveItem(item.id)} className="text-gray-400 hover:text-red-500 transition-colors">
                            <Trash2 size={18} />
                          </button>
                        </div>
                        <p className="text-sm text-gray-500 mb-2">KSh {item.price.toLocaleString()} each</p>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
                            <button 
                              onClick={() => onUpdateQuantity(item.id, -1)}
                              className="px-3 py-1 hover:bg-gray-50 text-gray-600"
                            >-</button>
                            <span className="px-3 py-1 font-medium text-gray-900">{item.quantity}</span>
                            <button 
                              onClick={() => onUpdateQuantity(item.id, 1)}
                              className="px-3 py-1 hover:bg-gray-50 text-gray-600"
                            >+</button>
                          </div>
                          <span className="font-bold text-gray-900 ml-auto">
                            KSh {(item.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <div className="space-y-6">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
                <h4 className="font-semibold text-[#000080] mb-2 flex items-center">
                  <CreditCard size={18} className="mr-2" />
                  Order Summary
                </h4>
                <div className="text-sm space-y-1 text-gray-600">
                  <div className="flex justify-between">
                    <span>Items ({items.length})</span>
                    <span>KSh {subtotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tax (5%)</span>
                    <span>KSh {tax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-blue-200">
                    <span>Total Amount</span>
                    <span>KSh {total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleCheckout} className="space-y-4">
                <h4 className="font-bold text-gray-900">Student Information</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        required
                        type="text"
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#000080]"
                        placeholder="John Doe"
                        value={studentInfo.name}
                        onChange={(e) => setStudentInfo({ ...studentInfo, name: e.target.value })}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">School Email</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        required
                        type="email"
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#000080]"
                        placeholder="j.doe@university.edu"
                        value={studentInfo.email}
                        onChange={(e) => setStudentInfo({ ...studentInfo, email: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <h4 className="font-bold text-gray-900 pt-4">Payment Method</h4>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('Cash')}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === 'Cash' 
                        ? 'border-[#000080] bg-blue-50 text-[#000080]' 
                        : 'border-gray-100 hover:border-gray-200 text-gray-500'
                    }`}
                  >
                    <Banknote size={24} className="mb-2" />
                    <span className="font-semibold">Cash</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('M-PESA')}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${
                      paymentMethod === 'M-PESA' 
                        ? 'border-[#000080] bg-blue-50 text-[#000080]' 
                        : 'border-gray-100 hover:border-gray-200 text-gray-500'
                    }`}
                  >
                    <Smartphone size={24} className="mb-2" />
                    <span className="font-semibold">M-PESA</span>
                  </button>
                </div>

                {paymentMethod === 'M-PESA' && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-sm font-medium text-gray-700">M-PESA Phone Number</label>
                      {studentInfo.phone.length === 10 && (
                        <span className="text-[10px] font-bold text-green-600 flex items-center gap-1">
                          <CheckCircle size={12} /> Valid Format
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        required
                        type="tel"
                        maxLength={10}
                        className={`w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-[#000080] transition-all ${
                          studentInfo.phone.length === 10 ? 'border-green-500 bg-green-50/30' : 'border-gray-200'
                        }`}
                        placeholder="0712345678"
                        value={studentInfo.phone}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '');
                          if (val.length <= 10) {
                            setStudentInfo({ ...studentInfo, phone: val });
                          }
                        }}
                      />
                    </div>
                    <p className="text-[10px] text-gray-400 mt-1 italic">STK push will be sent to this number.</p>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-4 bg-[#FF8C00] text-white rounded-xl font-bold text-lg hover:bg-[#e67e00] transition-colors shadow-lg shadow-orange-200 mt-6"
                >
                  {paymentMethod === 'M-PESA' ? 'Prompt M-PESA Payment' : 'Confirm & Pay'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="w-full py-2 text-gray-500 font-medium hover:text-gray-700"
                >
                  Back to Tray
                </button>
              </form>
            </div>
          )}

          {step === 'mpesa-prompt' && (
            <div className="h-full flex flex-col items-center justify-center text-center p-4">
              <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mb-6 relative">
                {mpesaStage === 'sending' && (
                  <Loader2 size={48} className="text-green-600 animate-spin" />
                )}
                {mpesaStage === 'waiting' && (
                  <div className="relative">
                    <Smartphone size={48} className="text-green-600 animate-pulse" />
                    <div className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full animate-ping" />
                  </div>
                )}
                {mpesaStage === 'confirmed' && (
                  <CheckCircle size={48} className="text-green-600 animate-in zoom-in" />
                )}
              </div>
              
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {mpesaStage === 'sending' && 'Initiating STK Push...'}
                {mpesaStage === 'waiting' && 'STK Push Sent!'}
                {mpesaStage === 'confirmed' && 'Payment Confirmed!'}
              </h3>
              
              <div className="text-gray-500 mb-8 max-w-[280px] mx-auto space-y-2">
                {mpesaStage === 'sending' && (
                  <p>Connecting to Safaricom Daraja API for secure payment processing...</p>
                )}
                {mpesaStage === 'waiting' && (
                  <>
                    <p>Please check your phone <span className="font-bold text-[#000080]">{studentInfo.phone}</span>.</p>
                    <p className="text-sm">Enter your M-PESA PIN to authorize the payment of <span className="font-bold">KSh {total.toLocaleString()}</span>.</p>
                  </>
                )}
                {mpesaStage === 'confirmed' && (
                  <p>Transaction successful! We are finalizing your order...</p>
                )}
              </div>
              
              {mpesaStage === 'waiting' && (
                <div className="w-full space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  <button
                    onClick={simulateMpesaSuccess}
                    className="w-full py-4 bg-green-600 text-white rounded-xl font-bold text-lg hover:bg-green-700 transition-colors shadow-lg shadow-green-100 flex items-center justify-center gap-2"
                  >
                    <Smartphone size={20} />
                    Simulate PIN Entry
                  </button>
                  <p className="text-xs text-gray-400 italic">This simulates the user entering their PIN on their mobile device.</p>
                  
                  <button
                    onClick={() => {
                      setStep('checkout');
                      setMpesaStage('idle');
                    }}
                    className="text-sm text-gray-500 hover:text-gray-700 font-medium"
                  >
                    Cancel Payment
                  </button>
                </div>
              )}
            </div>
          )}

          {step === 'success' && (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6 animate-bounce">
                <CheckCircle size={48} />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Order Successful!</h3>
              <p className="text-gray-500 mb-8">
                A digital receipt has been sent to <br />
                <span className="font-semibold text-[#000080]">{studentInfo.email}</span>
              </p>
              
              <div className="w-full space-y-3">
                <button
                  onClick={() => generateReceipt({
                    id: 'MOCK-ID',
                    studentName: studentInfo.name,
                    studentEmail: studentInfo.email,
                    phoneNumber: studentInfo.phone,
                    paymentMethod: paymentMethod,
                    items: items,
                    total: total,
                    timestamp: new Date().toISOString()
                  })}
                  className="w-full py-3 border-2 border-[#000080] text-[#000080] rounded-xl font-bold hover:bg-blue-50 transition-colors"
                >
                  Download PDF Receipt
                </button>
                <button
                  onClick={() => {
                    onClose();
                    setStep('cart');
                    setStudentInfo({ name: '', email: '', phone: '' });
                    setPaymentMethod('Cash');
                  }}
                  className="w-full py-3 bg-[#000080] text-white rounded-xl font-bold hover:bg-[#000066] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>

        {step === 'cart' && items.length > 0 && (
          <div className="p-6 border-t border-gray-100 bg-gray-50">
            <div className="flex justify-between mb-4 text-lg">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-bold text-gray-900">KSh {subtotal.toLocaleString()}</span>
            </div>
            <button
              onClick={() => setStep('checkout')}
              className="w-full py-4 bg-[#FF8C00] text-white rounded-xl font-bold text-lg hover:bg-[#e67e00] transition-colors shadow-lg shadow-orange-200"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Cart;
