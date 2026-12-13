import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPayments() {
      setLoading(true);
      try {
        const data = await apiRequest('/bookings/payments');
        setPayments(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadPayments();
  }, []);

  const totalPaid = payments
    .filter((p) => p.paymentStatus === 'PAID')
    .reduce((sum, p) => sum + Number(p.totalPrice), 0);

  const totalRefunded = payments
    .filter((p) => p.paymentStatus === 'REFUNDED')
    .reduce((sum, p) => sum + Number(p.totalPrice), 0);

  const filteredPayments = payments.filter((p) =>
    filter === 'ALL' ? true : p.paymentStatus === filter
  );

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">Payments & Refunds</h1>
      <p className="text-sm text-slate-500 mt-0.5 mb-6">
        Track all ticket transactions, payment methods, and automatic cancellation refunds.
      </p>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-400">Net Spent</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">${totalPaid.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-400">Refunded</p>
          <p className="text-2xl font-semibold text-amber-600 mt-1">${totalRefunded.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <p className="text-xs font-medium uppercase text-slate-400">Transactions</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">{payments.length}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4">
        {['ALL', 'PAID', 'REFUNDED'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              filter === tab
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 py-12 text-center">Loading transactions...</p>
      ) : filteredPayments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-slate-600 font-medium">No payment records found</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Transaction ID</th>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      {item.transactionId || `TXN-${item.id}`}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{item.event.name}</p>
                      <p className="text-xs text-slate-500">
                        {item.tickets} ticket(s) &middot; {item.event.eventCode}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-slate-700">
                      {item.paymentMethod}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(item.bookedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ${Number(item.totalPrice).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          item.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}