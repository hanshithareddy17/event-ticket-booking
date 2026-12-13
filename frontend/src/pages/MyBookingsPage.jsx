import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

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
      <h1 className="text-2xl font-semibold text-slate-900">My Bookings</h1>
      <p className="text-sm text-slate-500 mt-0.5 mb-6">
        View your ticket reservations and cancel upcoming bookings if needed.
      </p>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 py-12 text-center">Loading bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-slate-600 font-medium">No bookings yet</p>
          <p className="text-sm text-slate-400 mt-1">Head to the Events page to book your first ticket.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const eventStarted = new Date(booking.event.dateTime) <= new Date();
            const canCancel = booking.status === 'CONFIRMED' && !eventStarted;

            return (
              <div
                key={booking.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">
                      {booking.event.name}
                    </h2>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {booking.status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-600 mt-1">
                    {booking.event.venue} &middot;{' '}
                    {new Date(booking.event.dateTime).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </p>

                  <p className="text-xs text-slate-500 mt-2">
                    {booking.tickets} ticket(s) &middot; Total:{' '}
                    <span className="font-medium text-slate-900">
                      ${Number(booking.totalPrice).toFixed(2)}
                    </span>{' '}
                    &middot; Booked on{' '}
                    {new Date(booking.bookedAt).toLocaleDateString()}
                  </p>
                </div>

                {canCancel && (
                  <button
                    onClick={() => handleCancel(booking.id)}
                    disabled={cancellingId === booking.id}
                    className="px-4 py-2 border border-red-200 text-red-600 text-sm font-medium rounded-lg hover:bg-red-50 disabled:opacity-50 cursor-pointer self-start sm:self-center"
                  >
                    {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}