import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';

const PAYMENT_METHODS = [
  { id: 'CARD', label: 'Credit / Debit Card' },
  { id: 'UPI', label: 'UPI' },
  { id: 'NETBANKING', label: 'Net Banking' },
];

export default function CheckoutPage() {
  const { eventId } = useParams();
  const location = useLocation();

  const [event, setEvent] = useState(location.state?.event || null);
  const [loadingEvent, setLoadingEvent] = useState(!location.state?.event);
  const [tickets, setTickets] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('CARD');

  // Simulated payment inputs for realistic checkout UX
  const [cardName, setCardName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('HDFC Bank');

  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (event) return;
    async function loadEvent() {
      setLoadingEvent(true);
      try {
        const all = await apiRequest('/events');
        const found = all.find((e) => e.id === Number(eventId));
        if (!found) {
          setError('Event not found or no longer available for booking.');
        } else {
          setEvent(found);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingEvent(false);
      }
    }
    loadEvent();
  }, [event, eventId]);

  const handlePayment = async (e) => {
    e.preventDefault();
    setError('');
    setProcessing(true);

    try {
      const booking = await apiRequest(`/events/${event.id}/book`, {
        method: 'POST',
        body: JSON.stringify({
          tickets: Number(tickets),
          paymentMethod,
        }),
      });
      setReceipt(booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loadingEvent) {
    return <p className="text-sm text-slate-500 py-16 text-center">Loading checkout...</p>;
  }

  if (!event) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="text-slate-700 font-medium">{error || 'Event unavailable'}</p>
        <Link
          to="/"
          className="inline-block mt-4 px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg"
        >
          Back to Events
        </Link>
      </main>
    );
  }

  // Confirmed Receipt & Digital Ticket Pass View
  if (receipt) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <span className="inline-block text-xs font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                Payment Confirmed
              </span>
              <h1 className="text-xl font-semibold text-slate-900 mt-2">{receipt.event.name}</h1>
              <p className="text-sm text-slate-500">{receipt.event.venue}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Event Code</p>
              <p className="font-mono text-sm font-semibold text-slate-900">
                {receipt.event.eventCode}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 py-5 border-b border-dashed border-slate-200 text-sm">
            <div>
              <p className="text-xs text-slate-400">Date & Time</p>
              <p className="font-medium text-slate-900 mt-0.5">
                {new Date(receipt.event.dateTime).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Tickets Admitted</p>
              <p className="font-medium text-slate-900 mt-0.5">{receipt.tickets} Seat(s)</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Transaction ID</p>
              <p className="font-mono text-xs font-medium text-slate-900 mt-0.5">
                {receipt.transactionId}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Paid via {receipt.paymentMethod}</p>
              <p className="font-semibold text-slate-900 mt-0.5">
                ${Number(receipt.totalPrice).toFixed(2)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Print / Save Pass
            </button>
            <div className="flex gap-2">
              <Link
                to="/payments"
                className="px-4 py-2 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50"
              >
                Payment History
              </Link>
              <Link
                to="/bookings"
                className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800"
              >
                My Bookings
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const totalAmount = (Number(event.ticketPrice) * Number(tickets || 0)).toFixed(2);

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/" className="text-sm text-slate-500 hover:text-slate-900">
        &larr; Back to Events
      </Link>

      <h1 className="text-2xl font-semibold text-slate-900 mt-2 mb-6">Complete Your Booking</h1>

      {error && (
        <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Form */}
        <form
          onSubmit={handlePayment}
          className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5"
        >
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Number of Tickets ({event.seatsAvailable} available)
            </label>
            <input
              type="number"
              min="1"
              max={event.seatsAvailable}
              step="1"
              required
              value={tickets}
              onChange={(e) => setTickets(e.target.value)}
              className="w-32 px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                    paymentMethod === method.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'CARD' && (
            <div className="space-y-3 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Name on Card
                </label>
                <input
                  type="text"
                  required
                  placeholder="Alice Johnson"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Card Number
                </label>
                <input
                  type="text"
                  required
                  maxLength={19}
                  placeholder="4532 0151 1283 0366"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Expiry</label>
                  <input
                    type="text"
                    required
                    placeholder="08/29"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">CVV</label>
                  <input
                    type="password"
                    required
                    placeholder="•••"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
            </div>
          )}

          {paymentMethod === 'UPI' && (
            <div className="pt-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">UPI ID</label>
              <input
                type="text"
                required
                placeholder="yourname@okaxis"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          )}

          {paymentMethod === 'NETBANKING' && (
            <div className="pt-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Select Bank</label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>State Bank of India</option>
                <option>Axis Bank</option>
                <option>Kotak Mahindra Bank</option>
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={processing || event.seatsAvailable <= 0}
            className="w-full py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {processing ? 'Processing Payment...' : `Pay $${totalAmount} & Confirm Tickets`}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="bg-white border border-slate-200 rounded-xl p-5 h-fit shadow-xs">
          <span className="text-xs font-mono text-slate-400">{event.eventCode}</span>
          <h2 className="text-lg font-semibold text-slate-900 mt-0.5">{event.name}</h2>
          <p className="text-sm text-slate-600 mt-1">{event.venue}</p>
          <p className="text-xs text-slate-500 mt-1">
            {new Date(event.dateTime).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </p>

          <div className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Price per ticket</span>
              <span>${Number(event.ticketPrice).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Quantity</span>
              <span>&times; {tickets || 0}</span>
            </div>
            <div className="flex justify-between font-semibold text-slate-900 text-base pt-2 border-t border-slate-100">
              <span>Total Payable</span>
              <span>${totalAmount}</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}