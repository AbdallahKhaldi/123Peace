// client/src/pages/SurveyBuilder.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { surveysAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowPathIcon,
  ArrowsUpDownIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  PaperAirplaneIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const QUESTION_TYPES = [
  'TEXT',
  'TEXTAREA',
  'NUMBER',
  'RATING',
  'SELECT',
  'MULTISELECT',
  'DATE',
  'EMAIL',
  'PHONE',
];

const SurveyBuilder = () => {
  const { id } = useParams(); // survey id
  const navigate = useNavigate();

  const [survey, setSurvey] = useState(null);
  const [loading, setLoading] = useState(true);

  // add/edit question
  const [showQModal, setShowQModal] = useState(false);
  const [editingQ, setEditingQ] = useState(null);
  const [qForm, setQForm] = useState(getEmptyQuestionForm());

  // send survey
  const [showSend, setShowSend] = useState(false);
  const [sendForm, setSendForm] = useState(getEmptySendForm());
  const [sending, setSending] = useState(false);

  // drag & drop
  const dragIndex = useRef(null);

  useEffect(() => {
    fetchSurvey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchSurvey() {
    setLoading(true);
    try {
      const res = await surveysAPI.getById(id);
      const s = res?.data?.survey || res?.data || {};
      // Normalize questions list & sort by order if available
      const questions =
        s.questions ||
        s.Questions ||
        s.items ||
        [];
      s._questions = (Array.isArray(questions) ? questions : []).slice().sort(byOrderThenId);
      setSurvey(s);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load survey');
    } finally {
      setLoading(false);
    }
  }

  const questionCount = useMemo(() => survey?._questions?.length ?? 0, [survey]);

  const handleOpenCreateQ = () => {
    setEditingQ(null);
    setQForm(getEmptyQuestionForm());
    setShowQModal(true);
  };

  const handleOpenEditQ = (q) => {
    setEditingQ(q.id);
    setQForm(fromEntityToQuestionForm(q));
    setShowQModal(true);
  };

  const handleSaveQ = async (e) => {
    e?.preventDefault?.();
    try {
      if (!qForm.label) {
        toast.error('Question label is required');
        return;
      }
      if (['SELECT', 'MULTISELECT'].includes(qForm.type) && !qForm.options.trim()) {
        toast.error('Options are required for select types');
        return;
      }
      const payload = toQuestionPayload(qForm);
      if (editingQ) {
        await surveysAPI.updateQuestion(id, editingQ, payload);
        toast.success('Question updated');
      } else {
        // new question goes to end
        payload.order = (survey?._questions?.length ?? 0) + 1;
        await surveysAPI.addQuestion(id, payload);
        toast.success('Question added');
      }
      setShowQModal(false);
      setEditingQ(null);
      setQForm(getEmptyQuestionForm());
      fetchSurvey();
    } catch (err) {
      console.error(err);
      toast.error('Save question failed');
    }
  };

  const handleDeleteQ = async (qid) => {
    if (!window.confirm('Delete this question?')) return;
    try {
      await surveysAPI.deleteQuestion(id, qid);
      toast.success('Question deleted');
      fetchSurvey();
    } catch (err) {
      console.error(err);
      toast.error('Delete failed');
    }
  };

  // Drag handlers
  const onDragStart = (index) => (e) => {
    dragIndex.current = index;
    e.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (index) => (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const onDrop = (index) => async (e) => {
    e.preventDefault();
    const from = dragIndex.current;
    const to = index;
    dragIndex.current = null;
    if (from === null || from === to) return;

    const list = survey._questions.slice();
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);

    // Reassign local order
    const reordered = list.map((q, i) => ({ ...q, order: i + 1 }));

    setSurvey((s) => ({ ...s, _questions: reordered }));

    // Persist new order – update each with its new 'order'
    try {
      await Promise.all(
        reordered.map((q) =>
          surveysAPI.updateQuestion(id, q.id, { order: q.order })
        )
      );
      toast.success('Order updated');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save order');
      fetchSurvey(); // revert if failed
    }
  };

  const handleSend = async (e) => {
    e?.preventDefault?.();
    try {
      setSending(true);
      // Build flexible payload; backend can pick what it needs
      const payload = {
        scope: sendForm.scope, // 'all' | 'cohort' | 'alumniIds' | 'emails'
        cohort: sendForm.cohort || undefined,
        alumniIds: parseIds(sendForm.alumniIds),
        emails: parseCsv(sendForm.emails),
        message: sendForm.message || undefined,
      };
      await surveysAPI.sendToAlumni(id, payload);
      toast.success('Survey sent successfully');
      setShowSend(false);
      setSendForm(getEmptySendForm());
    } catch (err) {
      console.error(err);
      toast.error('Failed to send survey');
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="spinner border-primary-600"></div>
      </div>
    );
  }

  if (!survey?.id) {
    return (
      <div className="card">
        <p className="text-red-700 font-medium">Survey not found.</p>
        <button className="btn btn-outline mt-4" onClick={fetchSurvey}>
          Try again
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-gray-900">{survey.title}</h1>
          <p className="text-gray-600 mt-2">Drag to reorder, edit questions, and send the survey.</p>
          <div className="flex items-center gap-2 mt-2">
            <span className={`badge ${survey.isActive ? 'badge-success' : 'badge-gray'}`}>
              {survey.isActive ? 'Active' : 'Inactive'}
            </span>
            <span className="badge badge-primary">{questionCount} questions</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-outline inline-flex items-center gap-2" onClick={fetchSurvey}>
            <ArrowPathIcon className="w-5 h-5" />
            Refresh
          </button>
          <button className="btn btn-success inline-flex items-center gap-2" onClick={() => setShowSend(true)}>
            <PaperAirplaneIcon className="w-5 h-5" />
            Send to Alumni
          </button>
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={handleOpenCreateQ}>
            <PlusIcon className="w-5 h-5" />
            Add Question
          </button>
        </div>
      </div>

      {/* Survey description */}
      {survey.description && (
        <div className="card mb-6">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary-50 text-primary-700">
              <ClipboardDocumentListIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm text-gray-600">Description</div>
              <p className="text-gray-900 whitespace-pre-wrap">{survey.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* Questions */}
      <div className="card">
        {questionCount === 0 ? (
          <EmptyState
            icon="❓"
            text="No questions yet. Add your first question to start building."
            ctaText="Add Question"
            onCta={handleOpenCreateQ}
          />
        ) : (
          <div className="space-y-3">
            {survey._questions.map((q, idx) => (
              <QuestionRow
                key={q.id}
                index={idx}
                q={q}
                onEdit={() => handleOpenEditQ(q)}
                onDelete={() => handleDeleteQ(q.id)}
                onDragStart={onDragStart(idx)}
                onDragOver={onDragOver(idx)}
                onDrop={onDrop(idx)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Question Modal */}
      {showQModal && (
        <Modal title={editingQ ? 'Edit Question' : 'Add Question'} onClose={() => setShowQModal(false)}>
          <form className="space-y-4" onSubmit={handleSaveQ}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field
                label="Label"
                value={qForm.label}
                onChange={(v) => setQForm((s) => ({ ...s, label: v }))}
                placeholder="e.g. How satisfied are you with the program?"
                required
              />
              <div>
                <label className="label">Type</label>
                <select
                  className="input"
                  value={qForm.type}
                  onChange={(e) => setQForm((s) => ({ ...s, type: e.target.value }))}
                >
                  {QUESTION_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            <Field
              label="Placeholder (optional)"
              value={qForm.placeholder}
              onChange={(v) => setQForm((s) => ({ ...s, placeholder: v }))}
              placeholder="Your answer…"
            />

            {/* Type-specific fields */}
            {['SELECT', 'MULTISELECT'].includes(qForm.type) && (
              <Field
                label="Options (comma-separated)"
                value={qForm.options}
                onChange={(v) => setQForm((s) => ({ ...s, options: v }))}
                placeholder="Option A, Option B, Option C"
              />
            )}

            {qForm.type === 'NUMBER' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Min (optional)"
                  type="number"
                  value={qForm.min}
                  onChange={(v) => setQForm((s) => ({ ...s, min: v }))}
                />
                <Field
                  label="Max (optional)"
                  type="number"
                  value={qForm.max}
                  onChange={(v) => setQForm((s) => ({ ...s, max: v }))}
                />
              </div>
            )}

            {qForm.type === 'RATING' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field
                  label="Scale Min"
                  type="number"
                  value={qForm.min ?? 1}
                  onChange={(v) => setQForm((s) => ({ ...s, min: v }))}
                />
                <Field
                  label="Scale Max"
                  type="number"
                  value={qForm.max ?? 5}
                  onChange={(v) => setQForm((s) => ({ ...s, max: v }))}
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Required</label>
                <select
                  className="input"
                  value={String(qForm.required)}
                  onChange={(e) => setQForm((s) => ({ ...s, required: e.target.value === 'true' }))}
                >
                  <option value="false">No</option>
                  <option value="true">Yes</option>
                </select>
              </div>
              <Field
                label="Help Text (optional)"
                value={qForm.helpText}
                onChange={(v) => setQForm((s) => ({ ...s, helpText: v }))}
                placeholder="Shown beneath the question"
              />
              <Field
                label="Key (optional, for exports)"
                value={qForm.key}
                onChange={(v) => setQForm((s) => ({ ...s, key: v }))}
                placeholder="e.g. satisfaction_score"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" className="btn btn-outline" onClick={() => setShowQModal(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                {editingQ ? 'Save Changes' : 'Add Question'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Send Survey Modal */}
      {showSend && (
        <Modal title="Send Survey to Alumni" onClose={() => setShowSend(false)}>
          <form className="space-y-4" onSubmit={handleSend}>
            <div>
              <label className="label">Audience</label>
              <select
                className="input"
                value={sendForm.scope}
                onChange={(e) => setSendForm((s) => ({ ...s, scope: e.target.value }))}
              >
                <option value="all">All alumni</option>
                <option value="cohort">By cohort</option>
                <option value="alumniIds">Specific alumni IDs</option>
                <option value="emails">Specific emails</option>
              </select>
            </div>

            {sendForm.scope === 'cohort' && (
              <Field
                label="Cohort"
                value={sendForm.cohort}
                onChange={(v) => setSendForm((s) => ({ ...s, cohort: v }))}
                placeholder="e.g. 2024"
              />
            )}

            {sendForm.scope === 'alumniIds' && (
              <Field
                label="Alumni IDs (comma-separated)"
                value={sendForm.alumniIds}
                onChange={(v) => setSendForm((s) => ({ ...s, alumniIds: v }))}
                placeholder="123, 456, 789"
              />
            )}

            {sendForm.scope === 'emails' && (
              <Field
                label="Emails (comma-separated)"
                value={sendForm.emails}
                onChange={(v) => setSendForm((s) => ({ ...s, emails: v }))}
                placeholder="a@ex.com, b@ex.com"
              />
            )}

            <div>
              <label className="label">Message (optional)</label>
              <textarea
                className="input min-h-[96px]"
                value={sendForm.message}
                onChange={(e) => setSendForm((s) => ({ ...s, message: e.target.value }))}
                placeholder="Intro or extra information to include with the survey invite"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" className="btn btn-outline" onClick={() => setShowSend(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-success inline-flex items-center gap-2" disabled={sending}>
                <PaperAirplaneIcon className="w-5 h-5" />
                {sending ? 'Sending…' : 'Send Survey'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

/* ---------------- components ---------------- */

const QuestionRow = ({ q, index, onEdit, onDelete, onDragStart, onDragOver, onDrop }) => {
  const typeBadge = (
    <span className="badge badge-primary text-xs">{q.type}</span>
  );
  const reqBadge = (
    <span className={`badge ${q.required ? 'badge-success' : 'badge-gray'} text-xs`}>
      {q.required ? 'Required' : 'Optional'}
    </span>
  );

  return (
    <div
      className="p-4 bg-gray-50 rounded-lg border border-gray-200 flex items-start justify-between gap-3"
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3 min-w-0">
        <div className="pt-1 text-gray-500 cursor-grab" title="Drag to reorder">
          <ArrowsUpDownIcon className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="text-gray-900 font-medium truncate">{q.label}</div>
            {typeBadge}
            {reqBadge}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            {renderTypeDetails(q)}
          </div>
          {q.helpText && <div className="text-xs text-gray-500 mt-1">Help: {q.helpText}</div>}
          {q.key && <div className="text-xs text-gray-500">Key: <span className="font-mono">{q.key}</span></div>}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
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

function getEmptyQuestionForm() {
  return {
    label: '',
    type: 'TEXT',
    placeholder: '',
    options: '',
    required: false,
    helpText: '',
    min: '',
    max: '',
    key: '',
  };
}

function fromEntityToQuestionForm(q = {}) {
  return {
    label: q.label || '',
    type: q.type || 'TEXT',
    placeholder: q.placeholder || '',
    options: (q.options && Array.isArray(q.options) ? q.options.join(', ') : (q.optionsText || '')) || (q.options || ''),
    required: !!q.required,
    helpText: q.helpText || '',
    min: q.min ?? '',
    max: q.max ?? '',
    key: q.key || '',
  };
}

function toQuestionPayload(f) {
  const payload = {
    label: f.label,
    type: f.type,
    placeholder: f.placeholder || undefined,
    required: !!f.required,
    helpText: f.helpText || undefined,
    key: f.key || undefined,
  };

  if (['SELECT', 'MULTISELECT'].includes(f.type)) {
    payload.options = parseOptions(f.options);
  }
  if (f.type === 'NUMBER' || f.type === 'RATING') {
    if (f.min !== '' && f.min !== null) payload.min = Number(f.min);
    if (f.max !== '' && f.max !== null) payload.max = Number(f.max);
  }

  return payload;
}

function parseOptions(s) {
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

function renderTypeDetails(q) {
  switch (q.type) {
    case 'TEXT':
      return 'Short text';
    case 'TEXTAREA':
      return 'Long text';
    case 'NUMBER':
      return `Number${q.min != null ? ` min ${q.min}` : ''}${q.max != null ? ` max ${q.max}` : ''}`;
    case 'RATING':
      return `Rating ${q.min ?? 1}–${q.max ?? 5}`;
    case 'SELECT':
      return `Select: ${(q.options || []).join(', ')}`;
    case 'MULTISELECT':
      return `Multiselect: ${(q.options || []).join(', ')}`;
    case 'DATE':
      return 'Date';
    case 'EMAIL':
      return 'Email';
    case 'PHONE':
      return 'Phone';
    default:
      return q.type || 'Custom';
  }
}

function getEmptySendForm() {
  return {
    scope: 'all',
    cohort: '',
    alumniIds: '',
    emails: '',
    message: '',
  };
}

function parseCsv(s) {
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseIds(s) {
  return s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => Number(x))
    .filter((n) => !Number.isNaN(n));
}

function byOrderThenId(a, b) {
  const ao = a.order ?? 0;
  const bo = b.order ?? 0;
  if (ao !== bo) return ao - bo;
  return String(a.id).localeCompare(String(b.id));
}

export default SurveyBuilder;
