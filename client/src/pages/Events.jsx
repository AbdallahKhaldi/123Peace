// client/src/pages/Events.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { eventsAPI } from '../utils/api';
import { toast } from 'react-toastify';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  ClockIcon,
  MapPinIcon,
  PencilSquareIcon,
  PlusIcon,
  XMarkIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ArrowsRightLeftIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_LIMIT = 12;

const Events = () => {
  const navigate = useNavigate();

  // data
  const [events, setEvents] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // paging / filters
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [view, setView] = useState('list'); // list | calendar
  const [status, setStatus] = useState('all'); // all | upcoming | past
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedDate, setSelectedDate] = useState(null); // calendar selection

  // modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(getEmptyForm());

  // import participants CSV (quick access – sends you to details to manage)
  const fileRef = useRef(null);

  useEffect(() => {
    fetchEvents(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status, startDate, endDate, view]);

  useEffect(() => {
    fetchEvents(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  async function fetchEvents(nextPage = 1) {
    setLoading(true);
    try {
      const params = {
        page: nextPage,
        limit,
        search: debouncedSearch || undefined,
        status: status !== 'all' ? status : undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      };

      // If a specific calendar day is selected, override range with that day.
      if (selectedDate && view === 'calendar') {
        const d = toYMD(selectedDate);
        params.startDate = d;
        params.endDate = d;
        params.status = undefined; // date filter dominates
      }

      const res = await eventsAPI.getAll(params);
      const data = res?.data || {};
      const list = data.events || data.items || data.results || [];
      const count = data.total ?? data.count ?? (Array.isArray(list) ? list.length : 0);
      setEvents(list);
      setTotal(count);
      if (nextPage !== page) setPage(nextPage);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  }

  const totalPages = useMemo(() => {
    if (!total || !limit) return 1;
    return Math.max(1, Math.ceil(total / limit));
  }, [total, limit]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(getEmptyForm());
    setShowModal(true);
  };

  const handleOpenEdit = (evt) => {
    setEditingId(evt.id);
    setFormData({
      name: evt.name || '',
      description: evt.description || '',
      location: evt.location || '',
      startDate: evt.startDate ? toDateInputValue(evt.startDate) : '',
      endDate: evt.endDate ? toDateInputValue(evt.endDate) : '',
      capacity: evt.capacity ?? '',
      type: evt.type || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    try {
      if (!formData.name || !formData.startDate) {
        toast.error('Name and Start Date are required');
        return;
      }
      if (editingId) {
        await eventsAPI.update(editingId, toPayload(formData));
        toast.success('Event updated');
      } else {
        await eventsAPI.create(toPayload(formData));
        toast.success('Event created');
      }
      setShowModal(false);
      fetchEvents(1);
    } catch (err) {
      console.error(err);
      toast.error('Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    try {
      await eventsAPI.delete(id);
      toast.success('Event deleted');
      if (events.length === 1 && page > 1) {
        setPage((p) => p - 1);
        fetchEvents(page - 1);
      } else {
        fetchEvents(page);
      }
    } catch (err) {
      console.error(err);
      toast.error('Delete failed');
    }
  };

  const onCalendarChange = (value) => {
    // react-calendar returns Date or [start,end]
    if (Array.isArray(value)) {
      setSelectedDate(null);
      setStartDate(toYMD(value[0]));
      setEndDate(toYMD(value[1]));
    } else {
      setSelectedDate(value);
      setStartDate('');
      setEndDate('');
    }
  };

  const clearDateFilters = () => {
    setSelectedDate(null);
    setStartDate('');
    setEndDate('');
    fetchEvents(1);
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Events</h1>
          <p className="text-gray-600 mt-2">
            Browse events in a list or calendar, filter by date, and manage records.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-outline inline-flex items-center gap-2"
            onClick={() => setView((v) => (v === 'list' ? 'calendar' : 'list'))}
          >
            <ArrowsRightLeftIcon className="w-5 h-5" />
            {view === 'list' ? 'Calendar View' : 'List View'}
          </button>
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={handleOpenCreate}>
            <PlusIcon className="w-5 h-5" />
            Create Event
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Search */}
          <div className="lg:col-span-4">
            <label className="label">Search</label>
            <div className="relative">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
              <input
                className="input pl-10"
                placeholder="Search by name, location..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Status */}
          <div className="lg:col-span-2">
            <label className="label">Status</label>
            <select
              className="input"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All</option>
              <option value="upcoming">Upcoming</option>
              <option value="past">Past</option>
            </select>
          </div>

          {/* Date range */}
          <div className="lg:col-span-2">
            <label className="label">Start Date</label>
            <input
              type="date"
              className="input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={!!selectedDate}
            />
          </div>
          <div className="lg:col-span-2">
            <label className="label">End Date</label>
            <input
              type="date"
              className="input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={!!selectedDate}
            />
          </div>

          <div className="lg:col-span-2">
            <label className="label">Rows</label>
            <select
              className="input"
              value={limit}
              onChange={(e) => {
                setLimit(parseInt(e.target.value, 10) || DEFAULT_LIMIT);
                setPage(1);
              }}
            >
              {[6, 12, 24, 48].map((n) => (
                <option key={n} value={n}>{n} / page</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            className="btn btn-secondary inline-flex items-center gap-2"
            onClick={() => fetchEvents(1)}
          >
            <ArrowPathIcon className="w-5 h-5" />
            Apply Filters
          </button>
          {(selectedDate || startDate || endDate) && (
            <button className="btn btn-outline" onClick={clearDateFilters}>
              Clear Dates
            </button>
          )}
        </div>
      </div>

      {/* Calendar view */}
      {view === 'calendar' && (
        <div className="card mb-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <Calendar
                onChange={onCalendarChange}
                value={selectedDate}
                selectRange
                className="w-full"
              />
              <p className="text-xs text-gray-500 mt-2">
                Tip: Select a single day or drag to select a range.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <CalendarDaysIcon className="w-5 h-5" />
                Events {selectedDate ? `on ${toDisplayDate(selectedDate)}` : (startDate || endDate) ? `in range` : '(all)'}
              </h3>
              {loading ? (
                <div className="flex justify-center items-center h-32">
                  <div className="spinner border-primary-600"></div>
                </div>
              ) : events.length === 0 ? (
                <EmptyState icon="📭" text="No events for the selected date(s)." />
              ) : (
                <div className="space-y-3 max-h-[28rem] overflow-auto pr-1">
                  {events.map((evt) => (
                    <EventRow key={evt.id} evt={evt} onEdit={() => handleOpenEdit(evt)} onDelete={() => handleDelete(evt.id)} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* List view */}
      {view === 'list' && (
        <div className="card">
          {loading ? (
            <div className="flex justify-center items-center h-48">
              <div className="spinner border-primary-600"></div>
            </div>
          ) : events.length === 0 ? (
            <EmptyState
              icon="📭"
              text="No events found. Create your first event!"
              ctaText="Create Event"
              onCta={handleOpenCreate}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {events.map((evt) => (
                  <EventCard
                    key={evt.id}
                    evt={evt}
                    onOpen={() => navigate(`/events/${evt.id}`)}
                    onEdit={() => handleOpenEdit(evt)}
                    onDelete={() => handleDelete(evt.id)}
                  />
                ))}
              </div>

              {/* Pagination */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6">
                <p className="text-sm text-gray-600">
                  Page <span className="font-medium">{page}</span> of{' '}
                  <span className="font-medium">{totalPages}</span> • Total{' '}
                  <span className="font-medium">{total}</span>
                </p>
                <div className="flex items-center gap-2">
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      setPage(1);
                      fetchEvents(1);
                    }}
                    disabled={page === 1}
                  >
                    ⟪ First
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      const p = Math.max(1, page - 1);
                      setPage(p);
                      fetchEvents(p);
                    }}
                    disabled={page === 1}
                  >
                    ‹ Prev
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      const p = Math.min(totalPages, page + 1);
                      setPage(p);
                      fetchEvents(p);
                    }}
                    disabled={page >= totalPages}
                  >
                    Next ›
                  </button>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      setPage(totalPages);
                      fetchEvents(totalPages);
                    }}
                    disabled={page >= totalPages}
                  >
                    Last ⟫
                  </button>
                  <button
                    className="btn btn-secondary inline-flex items-center gap-2"
                    onClick={() => fetchEvents(page)}
                    title="Refresh"
                  >
                    <ArrowPathIcon className="w-5 h-5" />
                    Refresh
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-gray-900 bg-opacity-50" onClick={() => setShowModal(false)} />
          <div className="relative z-10 w-full max-w-2xl card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Event' : 'Create Event'}
              </h3>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => setShowModal(false)}>
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSave}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Name"
                  value={formData.name}
                  onChange={(v) => setFormData((s) => ({ ...s, name: v }))}
                  placeholder="Community Meetup"
                  required
                />
                <Field
                  label="Location"
                  value={formData.location}
                  onChange={(v) => setFormData((s) => ({ ...s, location: v }))}
                  placeholder="University Hall A"
                />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea
                  className="input min-h-[96px]"
                  value={formData.description}
                  onChange={(e) => setFormData((s) => ({ ...s, description: e.target.value }))}
                  placeholder="What is this event about?"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Start Date</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={formData.startDate}
                    onChange={(e) => setFormData((s) => ({ ...s, startDate: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <label className="label">End Date</label>
                  <input
                    type="datetime-local"
                    className="input"
                    value={formData.endDate}
                    onChange={(e) => setFormData((s) => ({ ...s, endDate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Capacity (optional)"
                  type="number"
                  value={formData.capacity}
                  onChange={(v) => setFormData((s) => ({ ...s, capacity: v }))}
                  placeholder="e.g. 120"
                />
                <Field
                  label="Type (optional)"
                  value={formData.type}
                  onChange={(v) => setFormData((s) => ({ ...s, type: v }))}
                  placeholder="Workshop / Meetup"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>

            {/* Quick hint for participants import */}
            {editingId && (
              <p className="text-xs text-gray-500 mt-3">
                Need to manage participants? Open the event and go to “Import participants” there.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/* --------- reusable bits --------- */

const EventRow = ({ evt, onEdit, onDelete }) => {
  const participants = evt._count?.participants ?? evt.participantsCount ?? 0;
  return (
    <div className="p-4 bg-gray-50 rounded-lg flex items-start justify-between gap-3">
      <div>
        <div className="font-medium text-gray-900">{evt.name}</div>
        <div className="text-sm text-gray-600 flex items-center gap-2 mt-1">
          <ClockIcon className="w-4 h-4" />
          <span>
            {formatDateTime(evt.startDate)}{evt.endDate ? ` – ${formatDateTime(evt.endDate)}` : ''}
          </span>
        </div>
        {evt.location && (
          <div className="text-sm text-gray-600 flex items-center gap-2">
            <MapPinIcon className="w-4 h-4" />
            <span>{evt.location}</span>
          </div>
        )}
        <div className="text-xs text-gray-500 mt-1">{participants} participants</div>
      </div>
      <div className="flex items-center gap-2">
        <Link to={`/events/${evt.id}`} className="btn btn-outline">
          Open
        </Link>
        <button className="btn btn-outline inline-flex items-center gap-2" onClick={onEdit}>
          <PencilSquareIcon className="w-4 h-4" />
          Edit
        </button>
        <button className="btn btn-danger inline-flex items-center gap-2" onClick={onDelete}>
          <TrashIcon className="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>
  );
};

const EventCard = ({ evt, onOpen, onEdit, onDelete }) => {
  const participants = evt._count?.participants ?? evt.participantsCount ?? 0;
  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{evt.name}</h3>
          <div className="text-sm text-gray-600 flex items-center gap-2 mt-1">
            <ClockIcon className="w-4 h-4" />
            <span>
              {formatDateTime(evt.startDate)}{evt.endDate ? ` – ${formatDateTime(evt.endDate)}` : ''}
            </span>
          </div>
          {evt.location && (
            <div className="text-sm text-gray-600 flex items-center gap-2">
              <MapPinIcon className="w-4 h-4" />
              <span>{evt.location}</span>
            </div>
          )}
          <div className="mt-2">
            <span className="badge badge-primary">{participants} participants</span>
          </div>
        </div>
        <CalendarDaysIcon className="w-8 h-8 text-primary-600" />
      </div>

      <div className="flex items-center justify-end gap-2 mt-4">
        <button className="btn btn-outline" onClick={onOpen}>
          Open
        </button>
        <button className="btn btn-outline inline-flex items-center gap-2" onClick={onEdit}>
          <PencilSquareIcon className="w-4 h-4" />
          Edit
        </button>
        <button className="btn btn-danger inline-flex items-center gap-2" onClick={onDelete}>
          <TrashIcon className="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>
  );
};

const Field = ({ label, value, onChange, placeholder, type = 'text', required }) => (
  <div>
    <label className="label">{label}</label>
    <input
      className="input"
      type={type}
      value={value ?? ''}
      onChange={(e) => onChange(type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
      placeholder={placeholder}
      required={required}
    />
  </div>
);

const EmptyState = ({ icon = 'ℹ️', text, ctaText, onCta }) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="text-4xl mb-2">{icon}</div>
    <p className="text-gray-600 mb-4 text-center">{text}</p>
    {ctaText && (
      <button className="btn btn-primary inline-flex items-center gap-2" onClick={onCta}>
        <PlusIcon className="w-5 h-5" />
        {ctaText}
      </button>
    )}
  </div>
);

/* --------- helpers --------- */

function getEmptyForm() {
  return {
    name: '',
    description: '',
    location: '',
    startDate: '',
    endDate: '',
    capacity: '',
    type: '',
  };
}

function toPayload(f) {
  // Convert datetime-local (no Z) to ISO if needed
  const payload = { ...f };
  if (payload.startDate && !payload.startDate.endsWith('Z') && !payload.startDate.includes('T00:00:00.000Z')) {
    payload.startDate = new Date(payload.startDate).toISOString();
  }
  if (payload.endDate) {
    payload.endDate = new Date(payload.endDate).toISOString();
  }
  if (payload.capacity === '') delete payload.capacity;
  return payload;
}

function toDateInputValue(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    // For datetime-local, need "YYYY-MM-DDTHH:mm"
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
    return iso.slice(0, 16);
  } catch {
    return '';
  }
}

function toYMD(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function toDisplayDate(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString();
  } catch {
    return '';
  }
}

function formatDateTime(dateLike) {
  if (!dateLike) return '—';
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString();
  } catch {
    return '—';
  }
}

// Debounce hook
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default Events;
