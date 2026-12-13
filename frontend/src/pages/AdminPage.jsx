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
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Create / Edit form state
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Add seats state: { [eventId]: seatCountString }
  const [seatInputs, setSeatInputs] = useState({});

  const fetchAllEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/events/search');
      setEvents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllEvents();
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
      fetchAllEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (event) => {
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
      fetchAllEvents();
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
      fetchAllEvents();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-2xl font-semibold text-slate-900">Admin Panel</h1>
      <p className="text-sm text-slate-500 mt-0.5 mb-6">
        Create, update, delete events, and manage seat availability.
      </p>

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

      {/* Create / Edit Event Form */}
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

      {/* Events Management Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">All Events ({events.length})</h2>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500 p-8 text-center">Loading events...</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-slate-500 p-8 text-center">No events created yet.</p>
        ) : (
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
        )}
      </div>
    </main>
  );
}