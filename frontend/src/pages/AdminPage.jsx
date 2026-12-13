import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client';

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

const EMPTY_FORM = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  dateTime: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toDateTimeLocal(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('monitoring');
  const [events, setEvents] = useState([]);
  const [monitoring, setMonitoring] = useState(null);
  const [bookingFilter, setBookingFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [seatInputs, setSeatInputs] = useState({});

  const loadDashboardData = async () => {
    setLoading(true);
    setError('');
    try {
      const [eventsData, monitoringData] = await Promise.all([
        apiRequest('/events/search'),
        apiRequest('/admin/monitoring'),
      ]);
      setEvents(eventsData);
      setMonitoring(monitoringData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setSubmitting(true);

    const payload = {
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        await apiRequest(`/events/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        setSuccessMsg(`Updated event "${payload.name}".`);
      } else {
        await apiRequest('/events', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setSuccessMsg(`Created event "${payload.name}".`);
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      loadDashboardData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (event) => {
    setActiveTab('events');
    setEditingId(event.id);
    setForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: toDateTimeLocal(event.dateTime),
      ticketPrice: String(event.ticketPrice),
      seatsAvailable: String(event.seatsAvailable),
    });
    setError('');
    setSuccessMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.name}" (${event.eventCode})?`)) return;
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest(`/events/${event.id}`, { method: 'DELETE' });
      setSuccessMsg(`Deleted event "${event.name}".`);
      loadDashboardData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddSeats = async (event) => {
    const seats = Number(seatInputs[event.id]);
    if (!Number.isInteger(seats) || seats < 1) {
      setError('Enter a whole number of at least 1 seat to add.');
      return;
    }
    setError('');
    setSuccessMsg('');
    try {
      await apiRequest(`/events/${event.id}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      });
      setSeatInputs((prev) => ({ ...prev, [event.id]: '' }));
      setSuccessMsg(`Added ${seats} seats to "${event.name}".`);
      loadDashboardData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredBookings =
    monitoring?.recentBookings?.filter((b) =>
      bookingFilter === 'ALL' ? true : b.status === bookingFilter
    ) || [];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Admin Console</h1>
          <p className="text-sm text-stone-500 mt-0.5">
            Live box-office telemetry, seat occupancy, and event inventory management.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setActiveTab('monitoring')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'monitoring'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Ticket Monitoring
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                activeTab === 'events'
                  ? 'bg-stone-900 text-white'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Manage Events
            </button>
          </div>

          <button
            type="button"
            onClick={loadDashboardData}
            className="px-3.5 py-2 bg-white border border-stone-200 text-stone-700 text-xs font-semibold rounded-xl hover:bg-stone-100 cursor-pointer shadow-xs"
          >
            Refresh
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex justify-between items-center">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="font-semibold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-stone-500 py-16 text-center">Loading dashboard...</p>
      ) : activeTab === 'monitoring' && monitoring ? (
        <div className="space-y-8">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs border-l-4 border-l-indigo-600">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Net Revenue
              </p>
              <p className="text-2xl font-bold text-stone-900 mt-1">
                ${Number(monitoring.summary.totalRevenue).toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs border-l-4 border-l-emerald-500">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Tickets Sold
              </p>
              <p className="text-2xl font-bold text-stone-900 mt-1">
                {monitoring.summary.totalTicketsSold}
              </p>
            </div>
            <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs border-l-4 border-l-amber-500">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Refunded
              </p>
              <p className="text-2xl font-bold text-amber-600 mt-1">
                ${Number(monitoring.summary.refundedAmount).toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs border-l-4 border-l-stone-800">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Bookings (Active / Cancelled)
              </p>
              <p className="text-2xl font-bold text-stone-900 mt-1">
                {monitoring.summary.confirmedBookings}{' '}
                <span className="text-sm font-normal text-stone-400">
                  / {monitoring.summary.cancelledBookings}
                </span>
              </p>
            </div>
          </div>

          {/* Seat Occupancy by Event */}
          <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200">
              <h2 className="text-base font-bold text-stone-900">Seat Occupancy & Event Revenue</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Sold / Capacity</th>
                    <th className="px-5 py-3.5 w-52">Occupancy</th>
                    <th className="px-5 py-3.5">Seats Left</th>
                    <th className="px-5 py-3.5 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {monitoring.eventStats.map((ev) => {
                    const barColor =
                      ev.occupancyRate >= 90
                        ? 'bg-rose-500'
                        : ev.occupancyRate >= 60
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';

                    return (
                      <tr key={ev.id} className="hover:bg-stone-50/60">
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-stone-900">{ev.name}</p>
                          <p className="text-xs text-stone-500">
                            {ev.eventCode} &middot; {ev.venue}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-stone-700 font-medium">
                          {ev.ticketsSold} / {ev.totalCapacity}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 bg-stone-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${barColor} rounded-full transition-all`}
                                style={{ width: `${ev.occupancyRate}%` }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-stone-600 w-9 text-right">
                              {ev.occupancyRate}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-stone-900">
                          {ev.seatsAvailable}
                        </td>
                        <td className="px-5 py-3.5 text-right font-bold text-stone-900">
                          ${Number(ev.revenue).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live Customer Bookings Monitor */}
          <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-stone-900">
                Customer Bookings ({filteredBookings.length})
              </h2>
              <div className="flex gap-1.5">
                {['ALL', 'CONFIRMED', 'CANCELLED'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setBookingFilter(status)}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      bookingFilter === status
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <p className="text-sm text-stone-500 p-8 text-center">No bookings match this filter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                    <tr>
                      <th className="px-5 py-3.5">Transaction</th>
                      <th className="px-5 py-3.5">Customer</th>
                      <th className="px-5 py-3.5">Event</th>
                      <th className="px-5 py-3.5">Tickets</th>
                      <th className="px-5 py-3.5">Payment</th>
                      <th className="px-5 py-3.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-stone-50/60">
                        <td className="px-5 py-3.5 font-mono text-xs text-stone-600">
                          {b.transactionId || `TXN-${b.id}`}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-stone-900">{b.user.name}</p>
                          <p className="text-xs text-stone-500">{b.user.email}</p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-stone-900">{b.event.name}</p>
                          <p className="text-xs text-stone-500">{b.event.eventCode}</p>
                        </td>
                        <td className="px-5 py-3.5 text-stone-700 font-medium">{b.tickets}</td>
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-stone-900">
                            ${Number(b.totalPrice).toFixed(2)}
                          </p>
                          <p className="text-xs text-stone-500">
                            {b.paymentMethod} &middot; {b.paymentStatus}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              b.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                                : 'bg-stone-100 text-stone-600'
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Manage Events Tab */
        <div>
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-stone-200/90 rounded-2xl p-6 mb-8 shadow-xs"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-stone-900">
                {editingId ? 'Edit Event' : 'Create New Event'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="text-xs font-semibold text-stone-500 hover:text-stone-900 cursor-pointer"
                >
                  Cancel editing
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Event Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CONC-404"
                  value={form.eventCode}
                  onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Event Name</label>
                <input
                  type="text"
                  required
                  placeholder="Indie Rock Night"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Venue</label>
                <input
                  type="text"
                  required
                  placeholder="Downtown Arena"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={form.dateTime}
                  onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                  className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="45.00"
                    value={form.ticketPrice}
                    onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                    className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">Seats</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    placeholder="100"
                    value={form.seatsAvailable}
                    onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                    className="w-full px-3.5 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-indigo-600 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-stone-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-200">
              <h2 className="text-base font-bold text-stone-900">All Events ({events.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-50 text-[11px] font-semibold uppercase tracking-wider text-stone-500 border-b border-stone-200">
                  <tr>
                    <th className="px-5 py-3.5">Event</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5">Seats</th>
                    <th className="px-5 py-3.5">Add Seats</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {events.map((event) => (
                    <tr key={event.id} className="hover:bg-stone-50/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-stone-900">{event.name}</p>
                        <p className="text-xs text-stone-500">
                          {event.eventCode} &middot; {event.venue} &middot; {event.category}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-stone-600 whitespace-nowrap">
                        {new Date(event.dateTime).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-stone-900">
                        ${Number(event.ticketPrice).toFixed(2)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-stone-900">
                        {event.seatsAvailable}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            step="1"
                            placeholder="+10"
                            value={seatInputs[event.id] || ''}
                            onChange={(e) =>
                              setSeatInputs((prev) => ({ ...prev, [event.id]: e.target.value }))
                            }
                            className="w-16 px-2 py-1 border border-stone-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddSeats(event)}
                            className="px-2.5 py-1 bg-stone-900 text-white text-xs font-semibold rounded-lg hover:bg-indigo-600 cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(event)}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event)}
                          className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}