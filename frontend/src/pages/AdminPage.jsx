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
  const [activeTab, setActiveTab] = useState('monitoring'); // 'monitoring' | 'events'
  const [events, setEvents] = useState([]);
  const [monitoring, setMonitoring] = useState(null);
  const [bookingFilter, setBookingFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Create / Edit form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Add seats state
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
          <h1 className="text-2xl font-semibold text-slate-900">Admin Console</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor live ticket sales, seat occupancy, and manage events.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveTab('monitoring')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                activeTab === 'monitoring'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Ticket Monitoring
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('events')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                activeTab === 'events'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Manage Events
            </button>
          </div>

          <button
            type="button"
            onClick={loadDashboardData}
            className="px-3 py-2 bg-white border border-slate-200 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex justify-between items-center">
          <span>{successMsg}</span>
          <button onClick={() => setSuccessMsg('')} className="font-medium cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 py-16 text-center">Loading dashboard...</p>
      ) : activeTab === 'monitoring' && monitoring ? (
        <div className="space-y-8">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-medium uppercase text-slate-400">Net Revenue</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                ${Number(monitoring.summary.totalRevenue).toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-medium uppercase text-slate-400">Tickets Sold</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {monitoring.summary.totalTicketsSold}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-medium uppercase text-slate-400">Refunded</p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">
                ${Number(monitoring.summary.refundedAmount).toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <p className="text-xs font-medium uppercase text-slate-400">Bookings (Active / Cancelled)</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {monitoring.summary.confirmedBookings}{' '}
                <span className="text-sm font-normal text-slate-400">
                  / {monitoring.summary.cancelledBookings}
                </span>
              </p>
            </div>
          </div>

          {/* Seat Occupancy by Event */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Seat Occupancy & Event Revenue</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Sold / Capacity</th>
                    <th className="px-4 py-3 w-48">Occupancy</th>
                    <th className="px-4 py-3">Seats Left</th>
                    <th className="px-4 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {monitoring.eventStats.map((ev) => (
                    <tr key={ev.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{ev.name}</p>
                        <p className="text-xs text-slate-500">
                          {ev.eventCode} &middot; {ev.venue}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {ev.ticketsSold} / {ev.totalCapacity}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-slate-900 rounded-full"
                              style={{ width: `${ev.occupancyRate}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium text-slate-600 w-9 text-right">
                            {ev.occupancyRate}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{ev.seatsAvailable}</td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        ${Number(ev.revenue).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Live Customer Bookings Monitor */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900">
                Customer Bookings ({filteredBookings.length})
              </h2>
              <div className="flex gap-1.5">
                {['ALL', 'CONFIRMED', 'CANCELLED'].map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setBookingFilter(status)}
                    className={`px-3 py-1 rounded text-xs font-medium cursor-pointer ${
                      bookingFilter === status
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredBookings.length === 0 ? (
              <p className="text-sm text-slate-500 p-8 text-center">No bookings match this filter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Transaction</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Event</th>
                      <th className="px-4 py-3">Tickets</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {b.transactionId || `TXN-${b.id}`}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{b.user.name}</p>
                          <p className="text-xs text-slate-500">{b.user.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{b.event.name}</p>
                          <p className="text-xs text-slate-500">{b.event.eventCode}</p>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{b.tickets}</td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            ${Number(b.totalPrice).toFixed(2)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {b.paymentMethod} &middot; {b.paymentStatus}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                              b.status === 'CONFIRMED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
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
            className="bg-white border border-slate-200 rounded-xl p-6 mb-8 shadow-xs"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900">
                {editingId ? 'Edit Event' : 'Create New Event'}
              </h2>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="text-sm text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Cancel editing
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Event Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CONC-404"
                  value={form.eventCode}
                  onChange={(e) => setForm({ ...form, eventCode: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Event Name</label>
                <input
                  type="text"
                  required
                  placeholder="Indie Rock Night"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Venue</label>
                <input
                  type="text"
                  required
                  placeholder="Downtown Arena"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={form.dateTime}
                  onChange={(e) => setForm({ ...form, dateTime: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Price ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    placeholder="45.00"
                    value={form.ticketPrice}
                    onChange={(e) => setForm({ ...form, ticketPrice: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Seats</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    placeholder="100"
                    value={form.seatsAvailable}
                    onChange={(e) => setForm({ ...form, seatsAvailable: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Saving...' : editingId ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">All Events ({events.length})</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Event</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3">Add Seats</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{event.name}</p>
                        <p className="text-xs text-slate-500">
                          {event.eventCode} &middot; {event.venue} &middot; {event.category}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {new Date(event.dateTime).toLocaleString(undefined, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        ${Number(event.ticketPrice).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {event.seatsAvailable}
                      </td>
                      <td className="px-4 py-3">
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
                            className="w-16 px-2 py-1 border border-slate-300 rounded text-xs focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddSeats(event)}
                            className="px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded hover:bg-slate-800 cursor-pointer"
                          >
                            Add
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(event)}
                          className="text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(event)}
                          className="text-xs font-medium text-red-600 hover:text-red-800 cursor-pointer"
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