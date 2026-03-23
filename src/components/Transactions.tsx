import React, { useState } from 'react';
import { Transaction } from '../types';
import { FileText, Download, Calendar, User, Mail, Search } from 'lucide-react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface TransactionsProps {
  transactions: Transaction[];
}

const Transactions: React.FC<TransactionsProps> = ({ transactions }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTransactions = transactions.filter(t => 
    t.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.studentEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.id.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const exportToCSV = () => {
    const headers = ['ID', 'Date', 'Student', 'Email', 'Payment', 'Phone', 'Total'];
    const rows = filteredTransactions.map(t => [
      t.id,
      new Date(t.timestamp).toLocaleString(),
      t.studentName,
      t.studentEmail,
      t.paymentMethod || 'Cash',
      t.phoneNumber || '-',
      t.total.toLocaleString()
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Transactions_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('East Canteen - Transaction Report', 105, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 105, 22, { align: 'center' });

    const tableData = filteredTransactions.map(t => [
      t.id,
      new Date(t.timestamp).toLocaleString(),
      t.studentName,
      t.paymentMethod || 'Cash',
      t.total.toLocaleString()
    ]);

    (doc as any).autoTable({
      startY: 30,
      head: [['ID', 'Date', 'Student', 'Payment', 'Total (KSh)']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillStyle: [0, 0, 128] }
    });

    doc.save(`Transactions_Report_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-[#000080]">Transaction History</h2>
        <div className="flex gap-2">
          <button
            onClick={exportToCSV}
            className="flex items-center px-4 py-2 border-2 border-gray-200 text-gray-600 rounded-lg hover:bg-gray-50 transition-colors font-medium"
          >
            <Download size={18} className="mr-2" />
            Export CSV
          </button>
          <button
            onClick={exportToPDF}
            className="flex items-center px-4 py-2 bg-[#000080] text-white rounded-lg hover:bg-[#000066] transition-colors font-medium"
          >
            <FileText size={18} className="mr-2" />
            Export PDF
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Search transactions by ID, name or email..."
          className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#000080]"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Order ID</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Date & Time</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Student</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Payment</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Total</th>
                <th className="px-6 py-4 text-sm font-semibold text-gray-600">Items</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((t) => (
                  <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm text-blue-600">{t.id}</td>
                    <td className="px-6 py-4 text-gray-600 text-sm">
                      <div className="flex items-center">
                        <Calendar size={14} className="mr-2 opacity-50" />
                        {new Date(t.timestamp).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-medium text-gray-900">{t.studentName}</span>
                        <span className="text-xs text-gray-500">{t.studentEmail}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className={`text-xs font-bold px-2 py-1 rounded-full inline-block w-fit ${
                          t.paymentMethod === 'M-PESA' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                        }`}>
                          {t.paymentMethod || 'Cash'}
                        </span>
                        {t.phoneNumber && (
                          <span className="text-[10px] text-gray-500 mt-1">{t.phoneNumber}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">KSh {t.total.toLocaleString()}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-500">
                        {t.items.reduce((sum, item) => sum + item.quantity, 0)} items
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400">
                    No transactions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Transactions;
