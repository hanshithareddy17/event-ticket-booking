import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const [activePass, setActivePass] = useState(null);

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/bookings/me');
      setBookings(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    setCancellingId(bookingId);
    setError('');
    try {
      await apiRequest(`/bookings/${bookingId}/cancel`, { method: 'POST' });
      fetchBookings();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Bookings</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Access your digital entry passes or cancel upcoming reservations for an automatic refund.
          </p>
        </div>
        <Link
          to="/"
          className="px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-indigo-600 transition-colors"
        >
          + Book More
        </Link>
      </div>

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-stone-500 py-12 text-center">Loading your tickets...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-14 text-center">
          <p className="text-stone-800 font-semibold">No reservations yet</p>
          <p className="text-sm text-stone-500 mt-1">
            Explore upcoming concerts, conferences, and sports events to book your first pass.
          </p>
          <Link
            to="/"
            className="inline-block mt-4 px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl"
          >
            Browse Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const isConfirmed = booking.status === 'CONFIRMED';
            const canCancel = isConfirmed && !eventStarted;

            return (
              <div
                key={booking.id}
                className="bg-white border border-stone-200/90 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-stone-400">
                      {booking.transactionId || `TXN-${booking.id}`}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        isConfirmed
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                          : 'bg-stone-100 text-stone-500'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-stone-900">{booking.event.name}</h2>

                  <p className="text-sm text-stone-600">
                    {booking.event.venue} &middot;{' '}
                    {new Date(booking.event.dateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>

                  <p className="text-xs text-stone-500 pt-1">
                    <span className="font-semibold text-stone-900">{booking.tickets} ticket(s)</span>{' '}
                    &middot; Total:{' '}
                    <span className="font-semibold text-stone-900">
                      ${Number(booking.totalPrice).toFixed(2)}
                    </span>{' '}
                    ({booking.paymentMethod || 'CARD'})
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  {isConfirmed && (
                    <button
                      type="button"
                      onClick={() => setActivePass(booking)}
                      className="px-3.5 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-indigo-600 transition-colors cursor-pointer"
                    >
                      View Pass
                    </button>
                  )}

                  {canCancel && (
                    <button
                      onClick={() => handleCancel(booking.id)}
                      disabled={cancellingId === booking.id}
                      className="px-3.5 py-2 border border-rose-200 text-rose-600 text-xs font-semibold rounded-xl hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Digital Pass Modal */}
      {activePass && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-xl">
            <div className="bg-stone-900 text-white p-6">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Valid Entry Pass
                </span>
                <span className="font-mono text-xs text-stone-400">
                  {activePass.event.eventCode}
                </span>
              </div>
              <h3 className="text-xl font-bold mt-2">{activePass.event.name}</h3>
              <p className="text-sm text-stone-300 mt-0.5">{activePass.event.venue}</p>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] uppercase font-semibold text-stone-400">Date & Time</p>
                  <p className="font-semibold text-stone-900 mt-0.5">
                    {new Date(activePass.event.dateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] uppercase font-semibold text-stone-400">Admit</p>
                  <p className="font-semibold text-stone-900 mt-0.5">
                    {activePass.tickets} Seat(s)
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-dashed border-stone-200 text-center">
                <p className="font-mono text-xs text-stone-500">
                  {activePass.transactionId || `TXN-${activePass.id}`}
                </p>
              </div>

              <div className="no-print flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50 cursor-pointer"
                >
                  Print Pass
                </button>
                <button
                  type="button"
                  onClick={() => setActivePass(null)}
                  className="px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-indigo-600 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}