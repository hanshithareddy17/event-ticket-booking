import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/client';

const CATEGORIES = [
  { id: '', label: 'All Events' },
  { id: 'concert', label: 'Concerts' },
  { id: 'conference', label: 'Conferences' },
  { id: 'sports', label: 'Sports' },
  { id: 'theatre', label: 'Theatre' },
];

const CATEGORY_STYLES = {
  concert: {
    bar: 'from-violet-600 to-indigo-600',
    badge: 'bg-violet-50 text-violet-700 border-violet-200/70',
  },
  conference: {
    bar: 'from-sky-600 to-blue-600',
    badge: 'bg-sky-50 text-sky-700 border-sky-200/70',
  },
  sports: {
    bar: 'from-emerald-600 to-teal-600',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  theatre: {
    bar: 'from-amber-500 to-rose-600',
    badge: 'bg-amber-50 text-amber-800 border-amber-200/70',
  },
};

export default function EventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    startDate: '',
    endDate: '',
  });

  const runQuery = async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value !== '') params.append(key, value);
      });
      const query = params.toString();
      const data = await apiRequest(query ? `/events/search?${query}` : '/events');
      setEvents(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runQuery(filters);
  }, []);

  const handleCategoryPill = (catId) => {
    const next = { ...filters, category: catId };
    setFilters(next);
    runQuery(next);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    runQuery(filters);
  };

  const handleResetFilters = () => {
    const cleared = {
      name: '',
      venue: '',
      category: '',
      minPrice: '',
      maxPrice: '',
      startDate: '',
      endDate: '',
    };
    setFilters(cleared);
    runQuery(cleared);
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Discovery Hero Banner */}
      <div className="bg-stone-900 text-white rounded-2xl p-6 sm:p-8 mb-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-300">
              Live Box Office
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
              Discover Upcoming Events
            </h1>
            <p className="text-sm text-stone-300 mt-1.5 max-w-xl">
              Browse verified venues, filter by date or budget, and lock your seats with instant digital pass delivery.
            </p>
          </div>
          <div className="text-xs text-stone-300 bg-white/10 px-3.5 py-2 rounded-xl border border-white/10 self-start md:self-end">
            Showing <span className="font-bold text-white">{events.length}</span> event(s)
          </div>
        </div>
      </div>

      {/* Category Quick Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryPill(cat.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                filters.category === cat.id
                  ? 'bg-stone-900 text-white shadow-xs'
                  : 'bg-white border border-stone-200 text-stone-600 hover:border-stone-300 hover:text-stone-900'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
        >
          {showAdvanced ? 'Hide price & date filters' : '+ Price & date filters'}
        </button>
      </div>

      {/* Search & Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-white border border-stone-200/90 rounded-2xl p-4 mb-7 shadow-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <input
              type="text"
              placeholder="Search event title..."
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
            />
          </div>
          <div className="sm:col-span-4">
            <input
              type="text"
              placeholder="City or venue..."
              value={filters.venue}
              onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
              className="w-full px-3.5 py-2.5 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
            />
          </div>
          <div className="sm:col-span-3 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-stone-900 text-white text-sm font-semibold rounded-xl hover:bg-indigo-600 transition-colors cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3.5 py-2.5 border border-stone-300 text-stone-700 text-sm font-medium rounded-xl hover:bg-stone-100 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-3 pt-3 border-t border-stone-100">
            <div>
              <label className="block text-[11px] font-semibold uppercase text-stone-400 mb-1">
                Min Price ($)
              </label>
              <input
                type="number"
                min="0"
                placeholder="0"
                value={filters.minPrice}
                onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-stone-400 mb-1">
                Max Price ($)
              </label>
              <input
                type="number"
                min="0"
                placeholder="500"
                value={filters.maxPrice}
                onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-stone-400 mb-1">
                From Date
              </label>
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase text-stone-400 mb-1">
                To Date
              </label>
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
          </div>
        )}
      </form>

      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Event Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-white border border-stone-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-14 text-center">
          <p className="text-stone-800 font-semibold text-base">No matching events found</p>
          <p className="text-sm text-stone-500 mt-1">
            Try clearing a filter or switching back to All Events.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 px-4 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map((event) => {
            const eventDate = new Date(event.dateTime);
            const isPast = eventDate <= new Date();
            const isSoldOut = event.seatsAvailable <= 0;
            const isLowStock = !isSoldOut && event.seatsAvailable <= 15;
            const disabled = isPast || isSoldOut;
            const style = CATEGORY_STYLES[event.category] || {
              bar: 'from-stone-700 to-stone-900',
              badge: 'bg-stone-100 text-stone-700 border-stone-200',
            };

            return (
              <article
                key={event.id}
                className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs hover:shadow-md hover:border-stone-300 transition-all"
              >
                <div>
                  {/* Category Gradient Accent Strip */}
                  <div className={`h-2 w-full bg-gradient-to-r ${style.bar}`} />

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${style.badge}`}
                      >
                        {event.category}
                      </span>
                      <span className="text-xs font-mono text-stone-400">{event.eventCode}</span>
                    </div>

                    <div className="flex items-start gap-3.5">
                      {/* Calendar Date Tile */}
                      <div className="w-12 shrink-0 rounded-xl bg-stone-50 border border-stone-200/80 py-1.5 text-center">
                        <p className="text-[10px] font-bold uppercase text-indigo-600">
                          {eventDate.toLocaleString('en-US', { month: 'short' })}
                        </p>
                        <p className="text-lg font-bold text-stone-900 leading-tight">
                          {eventDate.getDate()}
                        </p>
                      </div>

                      <div>
                        <h2 className="text-lg font-bold text-stone-900 group-hover:text-indigo-600 transition-colors leading-snug">
                          {event.name}
                        </h2>
                        <p className="text-sm text-stone-600 mt-1 flex items-center gap-1.5">
                          <svg className="w-3.5 h-3.5 text-stone-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          <span>{event.venue}</span>
                        </p>
                        <p className="text-xs text-stone-400 mt-1">
                          {eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-stone-50/70 border-t border-stone-100 flex items-center justify-between">
                  <div>
                    <p className="text-xl font-bold text-stone-900">
                      ${Number(event.ticketPrice).toFixed(2)}
                      <span className="text-xs font-normal text-stone-400"> / seat</span>
                    </p>
                    <p
                      className={`text-xs font-medium mt-0.5 ${
                        isSoldOut
                          ? 'text-rose-600'
                          : isLowStock
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {isSoldOut
                        ? 'Sold out'
                        : isLowStock
                        ? `Only ${event.seatsAvailable} seats left`
                        : `${event.seatsAvailable} seats available`}
                    </p>
                  </div>

                  <button
                    onClick={() => navigate(`/checkout/${event.id}`, { state: { event } })}
                    disabled={disabled}
                    className="px-4 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl hover:bg-indigo-600 transition-colors disabled:bg-stone-200 disabled:text-stone-400 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                  >
                    {isPast ? 'Ended' : isSoldOut ? 'Sold Out' : 'Get Tickets'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}