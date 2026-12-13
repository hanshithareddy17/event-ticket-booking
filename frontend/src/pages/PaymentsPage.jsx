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

  const paidItems = payments.filter((p) => p.paymentStatus === 'PAID');
  const refundedItems = payments.filter((p) => p.paymentStatus === 'REFUNDED');

  const totalPaid = paidItems.reduce((sum, p) => sum + Number(p.totalPrice), 0);
  const totalRefunded = refundedItems.reduce((sum, p) => sum + Number(p.totalPrice), 0);

  const filteredPayments = payments.filter((p) =>
    filter === 'ALL' ? true : p.paymentStatus === filter
  );

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-bold text-stone-900">Payments & Refunds</h1>
      <p className="text-sm text-stone-500 mt-0.5 mb-6">
        Complete ledger of your ticket payments, payment channels, and cancellation refunds.
      </p>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Net Ticket Spend
          </p>
          <p className="text-2xl font-bold text-stone-900 mt-1">${totalPaid.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Refunded to Source
          </p>
          <p className="text-2xl font-bold text-amber-600 mt-1">${totalRefunded.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Total Transactions
          </p>
          <p className="text-2xl font-bold text-stone-900 mt-1">{payments.length}</p>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 mb-4">
        {[
          { id: 'ALL', label: `All (${payments.length})` },
          { id: 'PAID', label: `Paid (${paidItems.length})` },
          { id: 'REFUNDED', label: `Refunded (${refundedItems.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-colors ${
              filter === tab.id
                ? 'bg-stone-900 text-white'
                : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-stone-500 py-12 text-center">Loading transactions...</p>
      ) : filteredPayments.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center">
          <p className="text-stone-700 font-semibold">No transactions found</p>
        </div>
      ) : (
        <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                <tr>
                  <th className="px-5 py-3.5">Transaction ID</th>
                  <th className="px-5 py-3.5">Event</th>
                  <th className="px-5 py-3.5">Channel</th>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredPayments.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/70 transition-colors">
                    <td className="px-5 py-3.5 font-mono text-xs text-stone-600">
                      {item.transactionId || `TXN-${item.id}`}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-stone-900">{item.event.name}</p>
                      <p className="text-xs text-stone-500">
                        {item.tickets} ticket(s) &middot; {item.event.eventCode}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded bg-stone-100 text-stone-700 text-xs font-semibold">
                        {item.paymentMethod}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-stone-500">
                      {new Date(item.bookedAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5 font-bold text-stone-900">
                      ${Number(item.totalPrice).toFixed(2)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                          item.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/70'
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