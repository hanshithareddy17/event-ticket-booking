import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';

const PAYMENT_METHODS = [
  { id: 'CARD', label: 'Card' },
  { id: 'UPI', label: 'UPI' },
  { id: 'NETBANKING', label: 'Net Banking' },
];

function TicketBarcode({ seed }) {
  const bars = Array.from({ length: 36 }, (_, i) => {
    const code = (seed || 'TXN-12345').charCodeAt(i % (seed || 'TXN-12345').length);
    return (code + i * 7) % 3 === 0 ? 'w-1' : 'w-0.5';
  });
  return (
    <div className="flex items-center justify-center gap-[2px] h-10 opacity-80" aria-hidden="true">
      {bars.map((widthClass, idx) => (
        <span key={idx} className={`${widthClass} h-full bg-stone-900 rounded-xs`} />
      ))}
    </div>
  );
}

export default function CheckoutPage() {
  const { eventId } = useParams();
  const location = useLocation();

  const [event, setEvent] = useState(location.state?.event || null);
  const [loadingEvent, setLoadingEvent] = useState(!location.state?.event);
  const [tickets, setTickets] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('CARD');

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
    return <p className="text-sm text-stone-500 py-16 text-center">Loading checkout...</p>;
  }

  if (!event) {
    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="text-stone-800 font-semibold">{error || 'Event unavailable'}</p>
        <Link
          to="/"
          className="inline-block mt-4 px-4 py-2 bg-stone-900 text-white text-sm font-semibold rounded-xl"
        >
          Back to Events
        </Link>
      </main>
    );
  }

  // Perforated Digital Boarding Pass View
  if (receipt) {
    return (
      <main className="max-w-xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-md">
          {/* Dark Ticket Header */}
          <div className="bg-stone-900 text-white p-6 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                Confirmed Entry Pass
              </span>
              <span className="font-mono text-xs text-stone-400">{receipt.event.eventCode}</span>
            </div>

            <h1 className="text-2xl font-bold mt-4 tracking-tight">{receipt.event.name}</h1>
            <p className="text-sm text-stone-300 mt-1">{receipt.event.venue}</p>
          </div>

          {/* Ticket Details */}
          <div className="p-6 sm:p-8">
            <div className="grid grid-cols-2 gap-5 text-sm">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Date & Time
                </p>
                <p className="font-semibold text-stone-900 mt-1">
                  {new Date(receipt.event.dateTime).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Admit
                </p>
                <p className="font-semibold text-stone-900 mt-1">{receipt.tickets} Ticket(s)</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Payment Method
                </p>
                <p className="font-semibold text-stone-900 mt-1">{receipt.paymentMethod}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  Total Paid
                </p>
                <p className="font-bold text-indigo-600 text-base mt-1">
                  ${Number(receipt.totalPrice).toFixed(2)}
                </p>
              </div>
            </div>

            {/* Perforated Tear Line */}
            <div className="relative my-7 flex items-center">
              <div className="w-6 h-6 rounded-full bg-stone-50 border border-stone-200 -ml-9 sm:-ml-11" />
              <div className="flex-1 border-t-2 border-dashed border-stone-200 mx-2" />
              <div className="w-6 h-6 rounded-full bg-stone-50 border border-stone-200 -mr-9 sm:-mr-11" />
            </div>

            {/* Barcode Stub */}
            <div className="text-center">
              <TicketBarcode seed={receipt.transactionId} />
              <p className="font-mono text-xs text-stone-500 mt-2">{receipt.transactionId}</p>
            </div>

            <div className="no-print mt-7 pt-5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2.5 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50 cursor-pointer"
              >
                Print / Save PDF
              </button>
              <div className="flex gap-2">
                <Link
                  to="/payments"
                  className="px-4 py-2.5 border border-stone-300 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-50"
                >
                  Payments
                </Link>
                <Link
                  to="/bookings"
                  className="px-4 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-indigo-600 transition-colors"
                >
                  My Bookings
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const totalAmount = (Number(event.ticketPrice) * Number(tickets || 0)).toFixed(2);
  const formattedPreviewNumber =
    cardNumber.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim() || '4532 •••• •••• 0366';

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <Link to="/" className="text-xs font-semibold text-stone-500 hover:text-stone-900">
            &larr; Back to Events
          </Link>
          <h1 className="text-2xl font-bold text-stone-900 mt-1">Checkout & Payment</h1>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="px-3 py-1 rounded-full bg-stone-900 text-white">1. Payment</span>
          <span className="text-stone-300">&rarr;</span>
          <span className="px-3 py-1 rounded-full bg-stone-200/70 text-stone-500">2. Digital Pass</span>
        </div>
      </div>

      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Form */}
        <form
          onSubmit={handlePayment}
          className="lg:col-span-2 bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-6"
        >
          {/* Quantity Selector */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-stone-50 border border-stone-200/80">
            <div>
              <p className="text-sm font-semibold text-stone-900">Select Seat Quantity</p>
              <p className="text-xs text-stone-500">{event.seatsAvailable} seats currently open</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTickets((t) => Math.max(1, Number(t) - 1))}
                className="w-9 h-9 rounded-lg border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max={event.seatsAvailable}
                step="1"
                required
                value={tickets}
                onChange={(e) => setTickets(e.target.value)}
                className="w-16 text-center py-1.5 border border-stone-300 rounded-lg text-sm font-semibold bg-white"
              />
              <button
                type="button"
                onClick={() => setTickets((t) => Math.min(event.seatsAvailable, Number(t) + 1))}
                className="w-9 h-9 rounded-lg border border-stone-300 bg-white font-bold text-stone-700 hover:bg-stone-100 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>

          {/* Payment Method Tabs */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500 mb-2">
              Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {PAYMENT_METHODS.map((method) => (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setPaymentMethod(method.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
                    paymentMethod === method.id
                      ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {method.label}
                </button>
              ))}
            </div>
          </div>

          {paymentMethod === 'CARD' && (
            <div className="space-y-4">
              {/* Interactive Live Virtual Card */}
              <div className="rounded-2xl bg-gradient-to-br from-stone-900 via-stone-800 to-indigo-950 text-white p-5 shadow-sm">
                <div className="flex justify-between items-center text-xs text-stone-400">
                  <span className="font-semibold tracking-wider uppercase">SeatPass Pay</span>
                  <span className="font-mono">VISA / MC</span>
                </div>
                <p className="font-mono text-lg sm:text-xl tracking-widest mt-6">
                  {formattedPreviewNumber}
                </p>
                <div className="flex justify-between items-end mt-6 text-xs">
                  <div>
                    <p className="text-[10px] uppercase text-stone-400">Cardholder</p>
                    <p className="font-medium tracking-wide uppercase mt-0.5">
                      {cardName || 'YOUR NAME'}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] uppercase text-stone-400">Expires</p>
                    <p className="font-mono mt-0.5">{cardExpiry || 'MM/YY'}</p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Name on Card
                </label>
                <input
                  type="text"
                  required
                  placeholder="Alice Johnson"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Card Number
                </label>
                <input
                  type="text"
                  required
                  maxLength={19}
                  placeholder="4532 0151 1283 0366"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">Expiry</label>
                  <input
                    type="text"
                    required
                    placeholder="08/29"
                    maxLength={5}
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">CVV</label>
                  <input
                    type="password"
                    required
                    placeholder="•••"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>
            </div>
          )}

          {paymentMethod === 'UPI' && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">UPI ID</label>
              <input
                type="text"
                required
                placeholder="yourname@okaxis"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          )}

          {paymentMethod === 'NETBANKING' && (
            <div>
              <label className="block text-xs font-semibold text-stone-600 mb-1">Select Bank</label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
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
            className="w-full py-3 bg-stone-900 text-white text-sm font-semibold rounded-xl hover:bg-indigo-600 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {processing ? 'Authorizing Payment...' : `Pay $${totalAmount} & Issue Pass`}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="bg-white border border-stone-200/90 rounded-2xl p-6 h-fit shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            Order Summary
          </p>
          <h2 className="text-lg font-bold text-stone-900 mt-1">{event.name}</h2>
          <p className="text-sm text-stone-600 mt-1">{event.venue}</p>
          <p className="text-xs text-stone-400 mt-1">
            {new Date(event.dateTime).toLocaleString(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </p>

          <div className="mt-5 pt-4 border-t border-stone-100 space-y-2.5 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Ticket price</span>
              <span>${Number(event.ticketPrice).toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Quantity</span>
              <span>&times; {tickets || 0}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Booking fee</span>
              <span className="text-emerald-600 font-medium">Free</span>
            </div>
            <div className="flex justify-between font-bold text-stone-900 text-base pt-3 border-t border-stone-200">
              <span>Total Payable</span>
              <span>${totalAmount}</span>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}