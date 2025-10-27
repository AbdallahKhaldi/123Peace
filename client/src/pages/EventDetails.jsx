// client/src/pages/EventDetails.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventsAPI, surveysAPI, alumniAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowPathIcon,
  ArrowUpTrayIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  MapPinIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  UserGroupIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_LIMIT = 20;

const EventDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [eventData, setEventData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Edit Event modal
  const [showEdit, setShowEdit] = useState(false);
  const [formData, setFormData] = useState(getEmptyEventForm());

  // Add Participant modal
  const [showAddP, setShowAddP] = useState(false);
  const [pForm, setPForm] = useState(getEmptyParticipantForm());
  const [alumniSearchResults, setAlumniSearchResults] = useState([]);
  const [searchingAlumni, setSearchingAlumni] = useState(false);
  const [showAlumniDropdown, setShowAlumniDropdown] = useState(false);
  const searchTimeoutRef = useRef(null);

  // Surveys linked to this event
  const [linkedSurveys, setLinkedSurveys] = useState([]);

  // Participants filters/paging
  const [pSearch, setPSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);

  // CSV import
  const fileRef = useRef(null);

  useEffect(() => {
    fetchEvent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchEvent() {
    setLoading(true);
    try {
      const res = await eventsAPI.getById(id);
      const ev = res?.data?.event || res?.data || {};
      setEventData(ev);
      setFormData(fromEntityToEventForm(ev));

      // Also fetch surveys linked to this event
      fetchLinkedSurveys();
    } catch (err) {
      console.error(err);
      toast.error('Failed to load event');
    } finally {
      setLoading(false);
    }
  }

  async function fetchLinkedSurveys() {
    try {
      const res = await surveysAPI.getAll({ eventId: id });
      const surveys = res?.data?.surveys || [];
      setLinkedSurveys(surveys);
    } catch (err) {
      console.error('Failed to fetch linked surveys:', err);
    }
  }

  // Search alumni by email or ID
  const searchAlumni = async (searchTerm) => {
    if (!searchTerm || searchTerm.length < 2) {
      setAlumniSearchResults([]);
      setShowAlumniDropdown(false);
      return;
    }

    try {
      setSearchingAlumni(true);
      const res = await alumniAPI.getAll({ search: searchTerm, limit: 10 });
      const results = res?.data?.alumni || [];
      setAlumniSearchResults(results);
      setShowAlumniDropdown(results.length > 0);
    } catch (err) {
      console.error('Search alumni error:', err);
    } finally {
      setSearchingAlumni(false);
    }
  };

  // Handle search input with debounce
  const handleSearchInputChange = (field, value) => {
    // Update the form field
    setPForm((s) => ({ ...s, [field]: value }));

    // Clear the timeout if user is still typing
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    // Debounce the search
    searchTimeoutRef.current = setTimeout(() => {
      searchAlumni(value);
    }, 300);
  };

  // Select an alumni from search results
  const handleSelectAlumni = (alumni) => {
    setPForm({
      alumniId: alumni.id,
      email: alumni.email,
      role: pForm.role || 'ATTENDEE',
      notes: pForm.notes || '',
    });
    setAlumniSearchResults([]);
    setShowAlumniDropdown(false);
  };

  const handleCreateBeforeSurvey = async () => {
    try {
      setSaving(true);
      const res = await surveysAPI.create({
        title: `Before Event: ${eventData.name}`,
        description: `Survey to be completed before attending ${eventData.name}`,
        surveyType: 'BEFORE_EVENT',
        eventId: id,
        isActive: true
      });
      const survey = res?.data?.survey || res?.data;
      toast.success('Before-event survey created');
      fetchLinkedSurveys();
      if (survey?.id) {
        navigate(`/surveys/${survey.id}/builder`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to create survey');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAfterSurvey = async () => {
    try {
      setSaving(true);
      const res = await surveysAPI.create({
        title: `After Event: ${eventData.name}`,
        description: `Feedback survey for ${eventData.name}`,
        surveyType: 'AFTER_EVENT',
        eventId: id,
        isActive: true
      });
      const survey = res?.data?.survey || res?.data;
      toast.success('After-event survey created');
      fetchLinkedSurveys();
      if (survey?.id) {
        navigate(`/surveys/${survey.id}/builder`);
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to create survey');
    } finally {
      setSaving(false);
    }
  };

  /* ----------------- Event edit ----------------- */

  const handleSaveEvent = async (e) => {
    e?.preventDefault?.();
    try {
      if (!formData.name || !formData.startDate) {
        toast.error('Name and Start Date are required');
        return;
      }
      setSaving(true);
      await eventsAPI.update(id, toEventPayload(formData));
      toast.success('Event updated');
      setShowEdit(false);
      fetchEvent();
    } catch (err) {
      console.error(err);
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  /* --------------- Participants --------------- */

  const participants = useMemo(() => {
    const list =
      eventData?.participants ||
      eventData?.Participants ||
      eventData?.attendees ||
      [];
    return Array.isArray(list) ? list : [];
  }, [eventData]);

  const filteredParticipants = useMemo(() => {
    if (!pSearch) return participants;
    const q = pSearch.toLowerCase();
    return participants.filter((p) => {
      const a = p.alumni || p.Alumni || {};
      return (
        String(a.fullName || '').toLowerCase().includes(q) ||
        String(a.email || '').toLowerCase().includes(q) ||
        String(p.role || '').toLowerCase().includes(q)
      );
    });
  }, [participants, pSearch]);

  const total = filteredParticipants.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const pageItems = filteredParticipants.slice((page - 1) * limit, page * limit);

  useEffect(() => {
    setPage(1);
  }, [pSearch, limit]);

  const handleRemoveParticipant = async (participantId) => {
    if (!window.confirm('Remove this participant from the event?')) return;
    try {
      await eventsAPI.removeParticipant(id, participantId);
      toast.success('Participant removed');
      fetchEvent();
    } catch (err) {
      console.error(err);
      toast.error('Failed to remove participant');
    }
  };

  const handleUpdateParticipantRole = async (participantId, newRole) => {
    try {
      await eventsAPI.updateParticipant(id, participantId, { role: newRole });
      toast.success('Role updated');
      fetchEvent();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update role');
    }
  };

  const handleAddParticipant = async (e) => {
    e?.preventDefault?.();
    try {
      if (!pForm.alumniId && !pForm.email) {
        toast.error('Provide Alumni ID or Email');
        return;
      }
      setSaving(true);
      await eventsAPI.addParticipant(id, {
        alumniId: pForm.alumniId || undefined,
        email: pForm.email || undefined,
        role: pForm.role || 'ATTENDEE',
        notes: pForm.notes || undefined,
      });
      toast.success('Participant added');
      setShowAddP(false);
      setPForm(getEmptyParticipantForm());
      fetchEvent();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.error || 'Failed to add participant');
    } finally {
      setSaving(false);
    }
  };

  const handleImportCsvClick = () => fileRef.current?.click();
  const handleImportCsv = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await eventsAPI.importParticipants(id, file);
      toast.success('Participants imported');
      fetchEvent();
    } catch (err) {
      console.error(err);
      toast.error('Import failed');
    } finally {
      e.target.value = '';
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  if (!eventData?.id) {
    return (
      <div className="card">
        <p className="text-red-700 font-medium">Event not found.</p>
        <button className="btn btn-outline mt-4" onClick={fetchEvent}>
          Try Again
        </button>
      </div>
    );
  }

  const participantsCount =
    eventData?._count?.participants ??
    eventData?.participantsCount ??
    participants.length;

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{eventData.name}</h1>
          <p className="text-gray-600 mt-2">Manage event details and participants</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-outline inline-flex items-center gap-2" onClick={fetchEvent}>
            <ArrowPathIcon className="w-5 h-5" />
            Refresh
          </button>
          <button className="btn btn-outline inline-flex items-center gap-2" onClick={handleImportCsvClick}>
            <ArrowUpTrayIcon className="w-5 h-5" />
            Import Participants (CSV)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImportCsv}
          />
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={() => setShowEdit(true)}>
            <PencilSquareIcon className="w-5 h-5" />
            Edit Event
          </button>
          <button className="btn btn-success inline-flex items-center gap-2" onClick={() => setShowAddP(true)}>
            <PlusIcon className="w-5 h-5" />
            Add Participant
          </button>
        </div>
      </div>

      {/* Event summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="card lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-900 mb-3">Event Information</h2>
          <div className="space-y-2">
            <InfoRow icon={ClockIcon} label="When" value={formatDateTimeRange(eventData.startDate, eventData.endDate)} />
            {eventData.location && (
              <InfoRow icon={MapPinIcon} label="Location" value={eventData.location} />
            )}
            {eventData.type && <InfoRow icon={CalendarDaysIcon} label="Type" value={eventData.type} />}
            {eventData.capacity ? (
              <InfoRow icon={UserGroupIcon} label="Capacity" value={eventData.capacity} />
            ) : null}
          </div>
          {eventData.description && (
            <>
              <div className="h-px bg-gray-200 my-4" />
              <div>
                <div className="text-sm text-gray-600 mb-1">Description</div>
                <p className="text-gray-900 whitespace-pre-wrap">{eventData.description}</p>
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-3">Summary</h2>
          <div className="space-y-2">
            <SummaryStat label="Participants" value={participantsCount} />
            <SummaryStat label="ID" value={<span className="font-mono text-sm">{eventData.id}</span>} />
          </div>
        </div>
      </div>

      {/* Surveys */}
      <div className="card mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardDocumentListIcon className="w-6 h-6 text-purple-600" />
            Event Surveys
          </h2>
          <div className="flex items-center gap-2">
            <button
              className="btn btn-outline inline-flex items-center gap-2"
              onClick={handleCreateBeforeSurvey}
              disabled={saving}
            >
              <PlusIcon className="w-5 h-5" />
              Create Before Survey
            </button>
            <button
              className="btn btn-outline inline-flex items-center gap-2"
              onClick={handleCreateAfterSurvey}
              disabled={saving}
            >
              <PlusIcon className="w-5 h-5" />
              Create After Survey
            </button>
          </div>
        </div>

        {linkedSurveys.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {linkedSurveys.map((survey) => (
              <Link
                key={survey.id}
                to={`/surveys/${survey.id}/builder`}
                className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-gray-900">{survey.title}</div>
                    <div className="text-sm text-gray-600 mt-1">
                      {survey._count?.questions || 0} questions • {survey._count?.responses || 0} responses
                    </div>
                  </div>
                  <span className={`badge ${survey.surveyType === 'BEFORE_EVENT' ? 'badge-info' : 'badge-success'} shrink-0`}>
                    {survey.surveyType === 'BEFORE_EVENT' ? 'Before' : 'After'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            No surveys created yet. Create a before or after event survey to collect feedback.
          </div>
        )}
      </div>

      {/* Participants */}
      <div className="card">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-3">
          <div className="flex-1">
            <label className="label">Search participants</label>
            <input
              className="input"
              placeholder="Search by name, email, role…"
              value={pSearch}
              onChange={(e) => setPSearch(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <label className="label mb-0">Rows</label>
            <select
              className="input"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value, 10) || DEFAULT_LIMIT)}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n} / page</option>
              ))}
            </select>
          </div>
        </div>

        {participants.length === 0 ? (
          <EmptyState
            icon="🧑‍🤝‍🧑"
            text="No participants yet."
            ctaText="Add Participant"
            onCta={() => setShowAddP(true)}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <Th>Alumni</Th>
                    <Th>Email</Th>
                    <Th>Role</Th>
                    <Th>Joined</Th>
                    <Th className="text-right pr-6">Actions</Th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {pageItems.map((p) => {
                    const a = p.alumni || p.Alumni || {};
                    return (
                      <tr key={p.id} className="hover:bg-gray-50">
                        <Td>
                          {a?.id ? (
                            <Link to={`/alumni/${a.id}`} className="text-primary-600 hover:underline font-medium">
                              {a.fullName || `Alumni #${a.id}`}
                            </Link>
                          ) : (
                            a.fullName || '—'
                          )}
                        </Td>
                        <Td>{a.email || '—'}</Td>
                        <Td>
                          <RoleSelect
                            value={p.role || 'ATTENDEE'}
                            onChange={(val) => handleUpdateParticipantRole(p.id, val)}
                          />
                        </Td>
                        <Td>{formatDate(p.createdAt)}</Td>
                        <Td className="text-right">
                          <button
                            className="btn btn-danger inline-flex items-center gap-2"
                            onClick={() => handleRemoveParticipant(p.id)}
                          >
                            <TrashIcon className="w-4 h-4" />
                            Remove
                          </button>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4">
              <p className="text-sm text-gray-600">
                Page <span className="font-medium">{page}</span> of{' '}
                <span className="font-medium">{totalPages}</span> • Total{' '}
                <span className="font-medium">{total}</span>
              </p>
              <div className="flex items-center gap-2">
                <button
                  className="btn btn-outline"
                  onClick={() => setPage(1)}
                  disabled={page === 1}
                >
                  ⟪ First
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  ‹ Prev
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Next ›
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => setPage(totalPages)}
                  disabled={page >= totalPages}
                >
                  Last ⟫
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Edit Event Modal */}
      {showEdit && (
        <Modal onClose={() => setShowEdit(false)} title="Edit Event">
          <form className="space-y-4" onSubmit={handleSaveEvent}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Name"
                value={formData.name}
                onChange={(v) => setFormData((s) => ({ ...s, name: v }))}
                required
              />
              <Field
                label="Location"
                value={formData.location}
                onChange={(v) => setFormData((s) => ({ ...s, location: v }))}
              />
            </div>

            <div>
              <label className="label">Description</label>
              <textarea
                className="input min-h-[96px]"
                value={formData.description}
                onChange={(e) => setFormData((s) => ({ ...s, description: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Start</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={formData.startDate}
                  onChange={(e) => setFormData((s) => ({ ...s, startDate: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="label">End (optional)</label>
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
              />
              <Field
                label="Type (optional)"
                value={formData.type}
                onChange={(v) => setFormData((s) => ({ ...s, type: v }))}
                placeholder="Workshop / Meetup"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" className="btn btn-outline" onClick={() => setShowEdit(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add Participant Modal */}
      {showAddP && (
        <Modal onClose={() => setShowAddP(false)} title="Add Participant">
          <form className="space-y-4" onSubmit={handleAddParticipant}>
            <p className="text-sm text-gray-600">
              Start typing an <span className="font-medium">Email</span> or <span className="font-medium">Name</span> to search for alumni. Both fields will auto-fill.
            </p>

            {/* Search Field */}
            <div className="relative">
              <label className="label">Search Alumni</label>
              <input
                className="input"
                type="text"
                placeholder="Type email or name to search..."
                onChange={(e) => handleSearchInputChange('email', e.target.value)}
                onFocus={() => {
                  if (alumniSearchResults.length > 0) setShowAlumniDropdown(true);
                }}
                autoComplete="off"
              />
              {searchingAlumni && (
                <div className="absolute right-3 top-10 text-gray-400">
                  <div className="spinner border-gray-400" style={{ width: 16, height: 16, borderWidth: 2 }}></div>
                </div>
              )}

              {/* Dropdown Results */}
              {showAlumniDropdown && alumniSearchResults.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                  {alumniSearchResults.map((alumni) => (
                    <div
                      key={alumni.id}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                      onClick={() => handleSelectAlumni(alumni)}
                    >
                      <div className="font-medium text-gray-900">{alumni.fullName}</div>
                      <div className="text-sm text-gray-600">{alumni.email}</div>
                      {alumni.phone && (
                        <div className="text-xs text-gray-500">{alumni.phone}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Auto-filled fields (read-only) */}
            {pForm.alumniId && pForm.email && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-2 text-green-700 font-medium mb-2">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Alumni Selected
                </div>
                <div className="text-sm text-gray-700">
                  <div><span className="font-medium">Email:</span> {pForm.email}</div>
                  <div className="text-xs text-gray-500 mt-1 font-mono">{pForm.alumniId}</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Role</label>
                <RoleSelect
                  value={pForm.role}
                  onChange={(val) => setPForm((s) => ({ ...s, role: val }))}
                />
              </div>
              <Field
                label="Notes (optional)"
                value={pForm.notes}
                onChange={(v) => setPForm((s) => ({ ...s, notes: v }))}
                placeholder="Any note about this participant"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" className="btn btn-outline" onClick={() => setShowAddP(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Adding…' : 'Add Participant'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

/* ---------------- components & helpers ---------------- */

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3">
    <div className="p-2 rounded-lg bg-primary-50 text-primary-700">
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <div className="text-sm text-gray-600">{label}</div>
      <div className="text-gray-900 font-medium">{value || '—'}</div>
    </div>
  </div>
);

const SummaryStat = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-gray-600">{label}</span>
    <span className="font-semibold text-gray-900">{value}</span>
  </div>
);

const RoleSelect = ({ value, onChange }) => {
  return (
    <select
      className="input"
      value={value || 'ATTENDEE'}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="ATTENDEE">Attendee</option>
      <option value="VOLUNTEER">Volunteer</option>
      <option value="SPEAKER">Speaker</option>
      <option value="ORGANIZER">Organizer</option>
      <option value="STAFF">Staff</option>
    </select>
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
      onChange={(e) =>
        onChange(type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)
      }
      placeholder={placeholder}
      required={required}
    />
  </div>
);

const Th = ({ children, className = '' }) => (
  <th className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

const Td = ({ children, className = '' }) => (
  <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 ${className}`}>{children}</td>
);

const EmptyState = ({ icon = 'ℹ️', text, ctaText, onCta }) => (
  <div className="flex flex-col items-center justify-center py-12">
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

/* ---------------- data helpers ---------------- */

function getEmptyEventForm() {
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

function fromEntityToEventForm(e = {}) {
  return {
    name: e.name || '',
    description: e.description || '',
    location: e.location || '',
    startDate: e.startDate ? toDatetimeLocal(e.startDate) : '',
    endDate: e.endDate ? toDatetimeLocal(e.endDate) : '',
    capacity: e.capacity ?? '',
    type: e.type || '',
  };
}

function toEventPayload(f) {
  const payload = { ...f };
  if (payload.startDate) payload.startDate = new Date(payload.startDate).toISOString();
  if (payload.endDate) payload.endDate = new Date(payload.endDate).toISOString();
  if (payload.capacity === '') delete payload.capacity;
  return payload;
}

function getEmptyParticipantForm() {
  return {
    alumniId: '',
    email: '',
    role: 'ATTENDEE',
    notes: '',
  };
}

function toDatetimeLocal(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
    return iso.slice(0, 16);
  } catch {
    return '';
  }
}

function formatDateTimeRange(start, end) {
  const s = formatDateTime(start);
  const e = end ? formatDateTime(end) : null;
  return e ? `${s} – ${e}` : s;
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

function formatDate(dateLike) {
  if (!dateLike) return '—';
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString();
  } catch {
    return '—';
  }
}

export default EventDetails;
