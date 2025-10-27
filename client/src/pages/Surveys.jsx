// client/src/pages/Surveys.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { surveysAPI, eventsAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowPathIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_LIMIT = 12;

const Surveys = () => {
  const navigate = useNavigate();

  // data
  const [surveys, setSurveys] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // filters / paging
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [status, setStatus] = useState('all'); // all | active | inactive

  // modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(getEmptyForm());
  const [saving, setSaving] = useState(false);

  // events for dropdown
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);

  useEffect(() => {
    fetchSurveys(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status]);

  useEffect(() => {
    fetchSurveys(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  async function fetchSurveys(nextPage = 1) {
    setLoading(true);
    try {
      const params = {
        page: nextPage,
        limit,
        search: debouncedSearch || undefined,
        isActive: status === 'all' ? undefined : status === 'active',
      };
      const res = await surveysAPI.getAll(params);
      const data = res?.data || {};
      const list = data.surveys || data.items || data.results || [];
      const count = data.total ?? data.count ?? (Array.isArray(list) ? list.length : 0);
      setSurveys(list);
      setTotal(count);
      if (nextPage !== page) setPage(nextPage);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load surveys');
    } finally {
      setLoading(false);
    }
  }

  const totalPages = useMemo(() => {
    if (!total || !limit) return 1;
    return Math.max(1, Math.ceil(total / limit));
  }, [total, limit]);

  const fetchEvents = async () => {
    setLoadingEvents(true);
    try {
      const res = await eventsAPI.getAll({ limit: 100 });
      const list = res?.data?.events || res?.data?.items || [];
      setEvents(list);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load events');
    } finally {
      setLoadingEvents(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData(getEmptyForm());
    fetchEvents();
    setShowModal(true);
  };

  const handleOpenEdit = (s) => {
    setEditingId(s.id);
    setFormData({
      title: s.title || '',
      description: s.description || '',
      isActive: !!s.isActive,
      surveyType: s.surveyType || 'STANDALONE',
      eventId: s.eventId || '',
    });
    fetchEvents();
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    try {
      if (!formData.title) {
        toast.error('Title is required');
        return;
      }
      setSaving(true);
      if (editingId) {
        await surveysAPI.update(editingId, formData);
        toast.success('Survey updated');
      } else {
        const res = await surveysAPI.create(formData);
        toast.success('Survey created');
        // optional: go straight to builder after creating
        const created = res?.data?.survey || res?.data;
        if (created?.id) {
          navigate(`/surveys/${created.id}/builder`);
        }
      }
      setShowModal(false);
      fetchSurveys(1);
    } catch (err) {
      console.error(err);
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this survey? All questions and responses may be affected.')) return;
    try {
      await surveysAPI.delete(id);
      toast.success('Survey deleted');
      if (surveys.length === 1 && page > 1) {
        setPage((p) => p - 1);
        fetchSurveys(page - 1);
      } else {
        fetchSurveys(page);
      }
    } catch (err) {
      console.error(err);
      toast.error('Delete failed');
    }
  };

  const handleToggleActive = async (s) => {
    try {
      await surveysAPI.update(s.id, { isActive: !s.isActive });
      toast.success(!s.isActive ? 'Survey activated' : 'Survey deactivated');
      fetchSurveys(page);
    } catch (err) {
      console.error(err);
      toast.error('Failed to toggle active');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Surveys</h1>
          <p className="text-gray-600 mt-2">Create surveys, manage status, and view responses.</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-outline inline-flex items-center gap-2" onClick={() => fetchSurveys(page)}>
            <ArrowPathIcon className="w-5 h-5" />
            Refresh
          </button>
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={handleOpenCreate}>
            <PlusIcon className="w-5 h-5" />
            Create Survey
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6">
            <label className="label">Search</label>
            <input
              className="input"
              placeholder="Search by title…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="lg:col-span-3">
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="lg:col-span-3">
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

        <div className="mt-3">
          <button className="btn btn-secondary inline-flex items-center gap-2" onClick={() => fetchSurveys(1)}>
            <ArrowPathIcon className="w-5 h-5" />
            Apply Filters
          </button>
        </div>
      </div>

      {/* List */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="spinner border-primary-600"></div>
          </div>
        ) : surveys.length === 0 ? (
          <EmptyState
            icon="📝"
            text="No surveys found."
            ctaText="Create Survey"
            onCta={handleOpenCreate}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {surveys.map((s) => (
                <SurveyCard
                  key={s.id}
                  survey={s}
                  onEdit={() => handleOpenEdit(s)}
                  onDelete={() => handleDelete(s.id)}
                  onToggle={() => handleToggleActive(s)}
                  onOpenBuilder={() => navigate(`/surveys/${s.id}/builder`)}
                  onOpenResponses={() => navigate(`/surveys/${s.id}/responses`)}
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
                    fetchSurveys(1);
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
                    fetchSurveys(p);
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
                    fetchSurveys(p);
                  }}
                  disabled={page >= totalPages}
                >
                  Next ›
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    setPage(totalPages);
                    fetchSurveys(totalPages);
                  }}
                  disabled={page >= totalPages}
                >
                  Last ⟫
                </button>
                <button
                  className="btn btn-secondary inline-flex items-center gap-2"
                  onClick={() => fetchSurveys(page)}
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

      {/* Create/Edit Modal */}
      {showModal && (
        <Modal title={editingId ? 'Edit Survey' : 'Create Survey'} onClose={() => setShowModal(false)}>
          <form className="space-y-4" onSubmit={handleSave}>
            <Field
              label="Title"
              value={formData.title}
              onChange={(v) => setFormData((s) => ({ ...s, title: v }))}
              placeholder="e.g. Annual Alumni Feedback"
              required
            />
            <div>
              <label className="label">Description</label>
              <textarea
                className="input min-h-[96px]"
                value={formData.description}
                onChange={(e) => setFormData((s) => ({ ...s, description: e.target.value }))}
                placeholder="What is this survey for?"
              />
            </div>
            <div>
              <label className="label">Survey Type</label>
              <select
                className="input"
                value={formData.surveyType || 'STANDALONE'}
                onChange={(e) => setFormData((s) => ({ ...s, surveyType: e.target.value, eventId: '' }))}
              >
                <option value="STANDALONE">Standalone Survey</option>
                <option value="BEFORE_EVENT">Before Event Survey</option>
                <option value="AFTER_EVENT">After Event Survey</option>
              </select>
            </div>

            {(formData.surveyType === 'BEFORE_EVENT' || formData.surveyType === 'AFTER_EVENT') && (
              <div>
                <label className="label">Link to Event</label>
                <select
                  className="input"
                  value={formData.eventId || ''}
                  onChange={(e) => setFormData((s) => ({ ...s, eventId: e.target.value }))}
                  required
                >
                  <option value="">Select an event...</option>
                  {loadingEvents ? (
                    <option disabled>Loading events...</option>
                  ) : (
                    events.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {evt.name} - {new Date(evt.startDate).toLocaleDateString()}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div>
              <label className="label">Active</label>
              <select
                className="input"
                value={String(formData.isActive)}
                onChange={(e) => setFormData((s) => ({ ...s, isActive: e.target.value === 'true' }))}
              >
                <option value="true">Yes</option>
                <option value="false">No</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

/* ---------------- components ---------------- */

const SurveyCard = ({ survey, onEdit, onDelete, onToggle, onOpenBuilder, onOpenResponses }) => {
  const responses =
    survey._count?.responses ??
    survey.responsesCount ??
    survey.responses?.length ??
    0;

  return (
    <div className="card flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ClipboardDocumentListIcon className="w-6 h-6 text-primary-600" />
            <h3 className="text-lg font-semibold text-gray-900 truncate">{survey.title}</h3>
          </div>
          {survey.description && (
            <p className="text-gray-600 mt-1 line-clamp-2">{survey.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2">
            <span className={`badge ${survey.isActive ? 'badge-success' : 'badge-gray'}`}>
              {survey.isActive ? 'Active' : 'Inactive'}
            </span>
            {survey.surveyType && survey.surveyType !== 'STANDALONE' && (
              <span className="badge badge-info">
                {survey.surveyType === 'BEFORE_EVENT' ? 'Before Event' : 'After Event'}
              </span>
            )}
            <span className="badge badge-primary">{responses} responses</span>
          </div>
          {survey.event && (
            <p className="text-xs text-gray-600 mt-1">
              Linked to: <span className="font-medium">{survey.event.name}</span>
            </p>
          )}
          {survey.createdAt && (
            <p className="text-xs text-gray-500 mt-1">Created {formatDate(survey.createdAt)}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 mt-4">
        <button className="btn btn-outline" onClick={onOpenBuilder}>
          Open Builder
        </button>
        <button className="btn btn-outline inline-flex items-center gap-2" onClick={onOpenResponses}>
          <CheckCircleIcon className="w-4 h-4" />
          View Responses
        </button>
        <button className="btn btn-outline inline-flex items-center gap-2" onClick={onEdit}>
          <PencilSquareIcon className="w-4 h-4" />
          Edit
        </button>
        <button className="btn btn-secondary" onClick={onToggle}>
          {survey.isActive ? 'Deactivate' : 'Activate'}
        </button>
        <button className="btn btn-danger inline-flex items-center gap-2" onClick={onDelete}>
          <TrashIcon className="w-4 h-4" />
          Delete
        </button>
      </div>
    </div>
  );
};

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center">
    <div className="absolute inset-0 bg-gray-900 bg-opacity-50" onClick={onClose} />
    <div className="relative z-10 w-full max-w-2xl card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-gray-900">{title}</h3>
        <button className="text-gray-500 hover:text-gray-700" onClick={onClose}>
          <XMarkIcon className="w-6 h-6" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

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

/* ---------------- helpers ---------------- */

function getEmptyForm() {
  return {
    title: '',
    description: '',
    isActive: true,
    surveyType: 'STANDALONE',
    eventId: '',
  };
}

function formatDate(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString();
  } catch {
    return '—';
  }
}

function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default Surveys;
