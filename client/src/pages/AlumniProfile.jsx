// client/src/pages/AlumniProfile.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { alumniAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowPathIcon,
  CalendarDaysIcon,
  ClipboardDocumentListIcon,
  EnvelopeIcon,
  MapPinIcon,
  PencilSquareIcon,
  PhoneIcon,
  UserIcon,
  XMarkIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
} from '@heroicons/react/24/outline';

const AlumniProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [alumni, setAlumni] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  const [formData, setFormData] = useState(getEmptyForm());

  useEffect(() => {
    fetchAlumni();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchAlumni() {
    setLoading(true);
    try {
      const res = await alumniAPI.getById(id);
      // Normalize shapes: prefer res.data.alumni, then res.data
      const a = res?.data?.alumni || res?.data || {};
      setAlumni(a);
      setFormData(fromEntityToForm(a));
    } catch (err) {
      console.error(err);
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  }

  const handleEditToggle = () => {
    if (!editing) {
      setFormData(fromEntityToForm(alumni));
      setEditing(true);
    } else {
      setEditing(false);
    }
  };

  const handleSave = async (e) => {
    e?.preventDefault?.();
    setSaving(true);
    try {
      await alumniAPI.update(id, formData);
      toast.success('Profile updated');
      setEditing(false);
      fetchAlumni();
    } catch (err) {
      console.error(err);
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDNC = async () => {
    if (!alumni) return;
    try {
      setSaving(true);
      await alumniAPI.update(id, { doNotContact: !alumni.doNotContact });
      toast.success(!alumni.doNotContact ? 'Marked as Do Not Contact' : 'DNC removed');
      fetchAlumni();
    } catch (err) {
      console.error(err);
      toast.error('Failed to toggle DNC');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkContactedToday = async () => {
    try {
      setSaving(true);
      const today = new Date().toISOString().substring(0, 10);
      await alumniAPI.update(id, { lastContacted: today });
      toast.success('Last contacted set to today');
      fetchAlumni();
    } catch (err) {
      console.error(err);
      toast.error('Failed to update last contacted');
    } finally {
      setSaving(false);
    }
  };

  const participation = useMemo(() => {
    // Try to find event participations in typical places
    const p =
      alumni?.eventParticipations ||
      alumni?.participations ||
      alumni?._count?.eventParticipations?.items ||
      [];
    return Array.isArray(p) ? p : [];
  }, [alumni]);

  const surveyResponses = useMemo(() => {
    const r =
      alumni?.surveyResponses ||
      alumni?.responses ||
      alumni?._count?.surveyResponses?.items ||
      [];
    return Array.isArray(r) ? r : [];
  }, [alumni]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  if (!alumni?.id) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 text-red-700">
          <ExclamationTriangleIcon className="w-5 h-5" />
          <p className="font-medium">Alumni not found.</p>
        </div>
        <button className="btn btn-outline mt-4" onClick={() => navigate('/alumni')}>
          Back to list
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{alumni.fullName || 'Untitled'}</h1>
          <p className="text-gray-600 mt-2">Alumni profile and activity</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-outline inline-flex items-center gap-2"
            onClick={fetchAlumni}
            disabled={saving}
            title="Refresh"
          >
            <ArrowPathIcon className="w-5 h-5" />
            Refresh
          </button>
          <button
            className="btn btn-secondary"
            onClick={handleToggleDNC}
            disabled={saving}
            title="Toggle Do Not Contact"
          >
            {alumni.doNotContact ? 'Remove DNC' : 'Mark DNC'}
          </button>
          <button
            className="btn btn-success"
            onClick={handleMarkContactedToday}
            disabled={saving}
            title="Set last contacted to today"
          >
            Mark Contacted Today
          </button>
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={handleEditToggle}>
            {editing ? (
              <>
                <XMarkIcon className="w-5 h-5" />
                Cancel
              </>
            ) : (
              <>
                <PencilSquareIcon className="w-5 h-5" />
                Edit Profile
              </>
            )}
          </button>
        </div>
      </div>

      {/* Top summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* About / Info */}
        <div className="card lg:col-span-2">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Profile</h2>
          {editing ? (
            <form className="space-y-4" onSubmit={handleSave}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Full Name"
                  value={formData.fullName}
                  onChange={(v) => setFormData((s) => ({ ...s, fullName: v }))}
                  placeholder="e.g. Abdallah Khaldi"
                  required
                />
                <Field
                  label="Cohort"
                  value={formData.cohort}
                  onChange={(v) => setFormData((s) => ({ ...s, cohort: v }))}
                  placeholder="e.g. 2024"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Email"
                  type="email"
                  value={formData.email}
                  onChange={(v) => setFormData((s) => ({ ...s, email: v }))}
                  placeholder="name@example.com"
                />
                <Field
                  label="Phone"
                  value={formData.phone}
                  onChange={(v) => setFormData((s) => ({ ...s, phone: v }))}
                  placeholder="+972-5x-xxxxxxx"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="City"
                  value={formData.city}
                  onChange={(v) => setFormData((s) => ({ ...s, city: v }))}
                  placeholder="e.g. Haifa"
                />
                <div>
                  <label className="label">Last Contacted</label>
                  <input
                    type="date"
                    className="input"
                    value={formData.lastContacted || ''}
                    onChange={(e) =>
                      setFormData((s) => ({ ...s, lastContacted: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Do Not Contact</label>
                  <select
                    className="input"
                    value={String(formData.doNotContact)}
                    onChange={(e) =>
                      setFormData((s) => ({ ...s, doNotContact: e.target.value === 'true' }))
                    }
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" className="btn btn-outline" onClick={handleEditToggle}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <Row
                icon={UserIcon}
                label="Full Name"
                value={alumni.fullName || '—'}
              />
              <Row
                icon={EnvelopeIcon}
                label="Email"
                value={
                  alumni.email ? (
                    <a className="text-primary-600 hover:underline" href={`mailto:${alumni.email}`}>
                      {alumni.email}
                    </a>
                  ) : (
                    '—'
                  )
                }
              />
              <Row
                icon={PhoneIcon}
                label="Phone"
                value={
                  alumni.phone ? (
                    <a className="text-primary-600 hover:underline" href={`tel:${alumni.phone}`}>
                      {alumni.phone}
                    </a>
                  ) : (
                    '—'
                  )
                }
              />
              <Row icon={ClipboardDocumentListIcon} label="Cohort" value={alumni.cohort || '—'} />
              <Row icon={MapPinIcon} label="City" value={alumni.city || '—'} />
              <Row
                icon={CalendarDaysIcon}
                label="Last Contacted"
                value={formatDate(alumni.lastContacted)}
              />
              <div className="flex items-center gap-2 pt-2">
                <span className={`badge ${alumni.doNotContact ? 'badge-danger' : 'badge-success'}`}>
                  {alumni.doNotContact ? 'Do Not Contact' : 'Contact Allowed'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Summary</h2>
          <div className="space-y-3">
            <Stat label="Event participations" value={safeCount(participation)} />
            <Stat label="Survey responses" value={safeCount(surveyResponses)} />
            <div className="pt-2">
              <span className="text-sm text-gray-600">ID</span>
              <div className="font-mono text-sm text-gray-900 mt-1">{alumni.id}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Participation */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Event Participation</h2>
          {safeCount(participation) === 0 ? (
            <EmptyState
              icon="📅"
              text="No event participation found."
              ctaText="Browse events"
              onCta={() => navigate('/events')}
            />
          ) : (
            <div className="space-y-2">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <Th>Event</Th>
                    <Th>Date</Th>
                    <Th>Role</Th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {participation.map((p) => {
                    const event = p.event || p.Event || {};
                    return (
                      <tr key={p.id || `${event.id}-${p.role || ''}`} className="hover:bg-gray-50">
                        <Td>
                          {event?.id ? (
                            <Link
                              to={`/events/${event.id}`}
                              className="text-primary-600 hover:underline"
                            >
                              {event.name || `Event #${event.id}`}
                            </Link>
                          ) : (
                            event.name || '—'
                          )}
                        </Td>
                        <Td>{formatDate(event.startDate || p.createdAt)}</Td>
                        <Td>{p.role || '—'}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Survey Responses */}
        <div className="card">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Survey Responses</h2>
          {safeCount(surveyResponses) === 0 ? (
            <EmptyState
              icon="📝"
              text="No survey responses found."
              ctaText="View surveys"
              onCta={() => navigate('/surveys')}
            />
          ) : (
            <div className="space-y-2">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <Th>Survey</Th>
                    <Th>Submitted</Th>
                    <Th>Answers</Th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {surveyResponses.map((r) => {
                    const survey = r.survey || r.Survey || {};
                    const answersCount = r.answersCount ?? r._count?.answers ?? (r.answers?.length ?? '—');
                    return (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <Td>
                          {survey?.id ? (
                            <Link
                              to={`/surveys/${survey.id}/responses`}
                              className="text-primary-600 hover:underline"
                            >
                              {survey.title || `Survey #${survey.id}`}
                            </Link>
                          ) : (
                            survey.title || '—'
                          )}
                        </Td>
                        <Td>{formatDate(r.createdAt)}</Td>
                        <Td>{answersCount}</Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ------------------ tiny components & helpers ------------------ */

const Field = ({ label, value, onChange, placeholder, type = 'text', required }) => (
  <div>
    <label className="label">{label}</label>
    <input
      className="input"
      type={type}
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
    />
  </div>
);

const Row = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-3">
    <div className="p-2 rounded-lg bg-primary-50 text-primary-700">
      <Icon className="w-5 h-5" />
    </div>
    <div>
      <div className="text-sm text-gray-600">{label}</div>
      <div className="text-gray-900 font-medium">{value}</div>
    </div>
  </div>
);

const Stat = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-sm text-gray-600">{label}</span>
    <div className="flex items-center gap-2">
      <span className="font-semibold text-gray-900">{value}</span>
      <CheckCircleIcon className="w-5 h-5 text-green-600" />
    </div>
  </div>
);

const Th = ({ children, className = '' }) => (
  <th
    className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${className}`}
  >
    {children}
  </th>
);

const Td = ({ children, className = '' }) => (
  <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 ${className}`}>{children}</td>
);

const EmptyState = ({ icon = 'ℹ️', text, ctaText, onCta }) => (
  <div className="flex flex-col items-center justify-center py-10">
    <div className="text-3xl mb-2">{icon}</div>
    <p className="text-gray-600 mb-4 text-center">{text}</p>
    {ctaText && (
      <button className="btn btn-outline" onClick={onCta}>
        {ctaText}
      </button>
    )}
  </div>
);

function getEmptyForm() {
  return {
    fullName: '',
    email: '',
    phone: '',
    cohort: '',
    city: '',
    doNotContact: false,
    lastContacted: '',
  };
}

function fromEntityToForm(a = {}) {
  return {
    fullName: a.fullName || '',
    email: a.email || '',
    phone: a.phone || '',
    cohort: a.cohort || '',
    city: a.city || '',
    doNotContact: !!a.doNotContact,
    lastContacted: a.lastContacted ? toDateInputValue(a.lastContacted) : '',
  };
}

function toDateInputValue(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().substring(0, 10);
  } catch {
    return '';
  }
}

function formatDate(s) {
  if (!s) return '—';
  try {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString();
  } catch {
    return '—';
  }
}

function safeCount(arr) {
  return Array.isArray(arr) ? arr.length : Number(arr || 0);
}

export default AlumniProfile;
