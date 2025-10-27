// client/src/pages/SurveyResponses.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { surveysAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  ClipboardDocumentListIcon,
  EyeIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_LIMIT = 20;

const SurveyResponses = () => {
  const { id } = useParams(); // survey id

  const [survey, setSurvey] = useState(null);
  const [responses, setResponses] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // filters / paging
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [search, setSearch] = useState(''); // free text (alumni name/email, answer text)
  const debouncedSearch = useDebounce(search, 400);
  const [alumniId, setAlumniId] = useState(''); // optional numeric filter

  // details modal
  const [showDetails, setShowDetails] = useState(false);
  const [activeResp, setActiveResp] = useState(null);

  useEffect(() => {
    fetchSurvey();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    fetchResponses(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, alumniId]);

  useEffect(() => {
    fetchResponses(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  async function fetchSurvey() {
    try {
      const res = await surveysAPI.getById(id);
      const s = res?.data?.survey || res?.data || {};
      setSurvey(s);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load survey');
    }
  }

  async function fetchResponses(nextPage = 1) {
    setLoading(true);
    try {
      const params = {
        page: nextPage,
        limit,
        search: debouncedSearch || undefined,
        alumniId: alumniId ? Number(alumniId) : undefined,
      };
      const res = await surveysAPI.getResponses(id, params);
      const data = res?.data || {};
      const list = data.responses || data.items || data.results || [];
      const count = data.total ?? data.count ?? (Array.isArray(list) ? list.length : 0);
      setResponses(Array.isArray(list) ? list : []);
      setTotal(count);
      if (nextPage !== page) setPage(nextPage);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load responses');
    } finally {
      setLoading(false);
    }
  }

  const totalPages = useMemo(() => {
    if (!total || !limit) return 1;
    return Math.max(1, Math.ceil(total / limit));
  }, [total, limit]);

  const handleOpenDetails = (r) => {
    setActiveResp(r);
    setShowDetails(true);
  };

  const exportCsv = () => {
    try {
      if (!responses.length) {
        toast.info('No responses to export');
        return;
      }
      const rows = buildCsvRows(survey, responses);
      const csv = toCsv(rows);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const title = (survey?.title || 'survey').replace(/[^\w-]+/g, '_');
      a.download = `${title}_responses.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      toast.error('Export failed');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-gray-900">Survey Responses</h1>
          <p className="text-gray-600 mt-2">
            View and export responses for{' '}
            {survey?.id ? (
              <span className="font-medium">
                <ClipboardDocumentListIcon className="inline w-4 h-4 text-primary-600 mr-1" />
                {survey.title}
              </span>
            ) : (
              'this survey'
            )}
          </p>
          {survey?.isActive != null && (
            <div className="mt-2">
              <span className={`badge ${survey.isActive ? 'badge-success' : 'badge-gray'}`}>
                {survey.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-outline inline-flex items-center gap-2" onClick={() => fetchResponses(page)}>
            <ArrowPathIcon className="w-5 h-5" />
            Refresh
          </button>
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={exportCsv}>
            <ArrowDownTrayIcon className="w-5 h-5" />
            Export CSV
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
              placeholder="Search by alumni name/email or answer text…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="lg:col-span-3">
            <label className="label">Alumni ID (optional)</label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 123"
              value={alumniId}
              onChange={(e) => setAlumniId(e.target.value)}
            />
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
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>{n} / page</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3">
          <button className="btn btn-secondary inline-flex items-center gap-2" onClick={() => fetchResponses(1)}>
            <ArrowPathIcon className="w-5 h-5" />
            Apply Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="spinner border-primary-600"></div>
          </div>
        ) : responses.length === 0 ? (
          <EmptyState icon="📭" text="No responses yet." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <Th>Alumni</Th>
                    <Th>Email</Th>
                    <Th>Submitted</Th>
                    <Th>Summary</Th>
                    <Th className="text-right pr-6">Actions</Th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {responses.map((r) => {
                    const alumni = r.alumni || r.Alumni || {};
                    return (
                      <tr key={r.id} className="hover:bg-gray-50">
                        <Td>
                          {alumni?.id ? (
                            <Link to={`/alumni/${alumni.id}`} className="text-primary-600 hover:underline font-medium">
                              {alumni.fullName || `Alumni #${alumni.id}`}
                            </Link>
                          ) : (
                            alumni.fullName || '—'
                          )}
                        </Td>
                        <Td>{alumni.email || '—'}</Td>
                        <Td>{formatDateTime(r.createdAt)}</Td>
                        <Td>
                          <AnswersPreview response={r} limit={2} />
                        </Td>
                        <Td className="text-right">
                          <button className="btn btn-outline inline-flex items-center gap-2" onClick={() => handleOpenDetails(r)}>
                            <EyeIcon className="w-4 h-4" />
                            View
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
                <button className="btn btn-outline" onClick={() => { setPage(1); fetchResponses(1); }} disabled={page === 1}>
                  ⟪ First
                </button>
                <button className="btn btn-outline" onClick={() => { const p = Math.max(1, page - 1); setPage(p); fetchResponses(p); }} disabled={page === 1}>
                  ‹ Prev
                </button>
                <button className="btn btn-outline" onClick={() => { const p = Math.min(totalPages, page + 1); setPage(p); fetchResponses(p); }} disabled={page >= totalPages}>
                  Next ›
                </button>
                <button className="btn btn-outline" onClick={() => { setPage(totalPages); fetchResponses(totalPages); }} disabled={page >= totalPages}>
                  Last ⟫
                </button>
                <button className="btn btn-secondary inline-flex items-center gap-2" onClick={() => fetchResponses(page)} title="Refresh">
                  <ArrowPathIcon className="w-5 h-5" />
                  Refresh
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Details modal */}
      {showDetails && (
        <Modal title="Response Details" onClose={() => setShowDetails(false)}>
          {activeResp ? <ResponseDetails survey={survey} response={activeResp} /> : null}
        </Modal>
      )}
    </div>
  );
};

/* ---------------- components ---------------- */

const AnswersPreview = ({ response, limit = 2 }) => {
  const pairs = responseToPairs(response).slice(0, limit);
  if (!pairs.length) return <span className="text-gray-500">—</span>;
  return (
    <div className="text-sm text-gray-700">
      {pairs.map(([label, value], idx) => (
        <div key={idx} className="truncate">
          <span className="text-gray-500">{label}:</span> {truncate(String(value ?? ''))}
        </div>
      ))}
      {responseToPairs(response).length > limit && (
        <div className="text-xs text-gray-400 mt-1">+ more…</div>
      )}
    </div>
  );
};

const ResponseDetails = ({ survey, response }) => {
  const pairs = responseToPairs(response, survey);
  const alumni = response.alumni || response.Alumni || {};
  return (
    <div className="space-y-4">
      <div className="bg-gray-50 rounded-lg p-4">
        <div className="text-sm text-gray-600">Submitted</div>
        <div className="font-medium text-gray-900">{formatDateTime(response.createdAt)}</div>
        <div className="mt-2 text-sm text-gray-600">Alumni</div>
        <div className="text-gray-900">
          {alumni?.id ? (
            <Link to={`/alumni/${alumni.id}`} className="text-primary-600 hover:underline font-medium">
              {alumni.fullName || `Alumni #${alumni.id}`}
            </Link>
          ) : (
            alumni.fullName || '—'
          )}
          {alumni.email ? <span className="text-gray-600"> • {alumni.email}</span> : null}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <Th>Question</Th>
              <Th>Answer</Th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {pairs.length === 0 ? (
              <tr>
                <Td colSpan={2}>No answers.</Td>
              </tr>
            ) : (
              pairs.map(([label, value], idx) => (
                <tr key={idx} className="align-top">
                  <Td className="w-1/3">{label}</Td>
                  <Td className="whitespace-pre-wrap break-words">{formatAnswer(value)}</Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const Modal = ({ title, onClose, children }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center">
    <div className="absolute inset-0 bg-gray-900 bg-opacity-50" onClick={onClose} />
    <div className="relative z-10 w-full max-w-3xl card">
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

const EmptyState = ({ icon = 'ℹ️', text }) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="text-4xl mb-2">{icon}</div>
    <p className="text-gray-600 mb-4 text-center">{text}</p>
  </div>
);

const Th = ({ children, className = '' }) => (
  <th className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

const Td = ({ children, className = '', colSpan }) => (
  <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 ${className}`} colSpan={colSpan}>
    {children}
  </td>
);

/* ---------------- helpers ---------------- */

function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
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

// Normalize varied backend shapes to flat pairs for display/export
function responseToPairs(response, survey = null) {
  // Preferred: response.answers is array of { questionId, label, value }
  const a = response.answers || response.Answers || response.data || response.payload || null;

  if (Array.isArray(a)) {
    return a.map((x) => [x.label || guessLabel(survey, x.questionId) || x.key || `Q${x.questionId ?? ''}`, normalizeValue(x.value)]);
  }

  if (a && typeof a === 'object') {
    // Object map { questionKeyOrId: value }
    return Object.entries(a).map(([k, v]) => [guessLabelByKey(survey, k) || k, normalizeValue(v)]);
  }

  // Fallback: nothing structured
  return [];
}

function guessLabel(survey, qid) {
  const qs = survey?.questions || survey?._questions || [];
  const q = qs.find((x) => String(x.id) === String(qid));
  return q?.label;
}
function guessLabelByKey(survey, key) {
  const qs = survey?.questions || survey?._questions || [];
  const q = qs.find((x) => x.key && String(x.key) === String(key));
  return q?.label;
}

function normalizeValue(v) {
  if (v == null) return '';
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
}

function truncate(s, n = 80) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function buildCsvRows(survey, responses) {
  // Build header from survey questions if present; otherwise union keys from responses
  const questionPairs = (survey?._questions || survey?.questions || []).map((q) => ({
    key: q.key || String(q.id),
    label: q.label || q.key || `Q${q.id}`,
  }));

  let headers = ['response_id', 'submitted_at', 'alumni_id', 'alumni_name', 'alumni_email'];
  let questionHeaders;

  if (questionPairs.length) {
    questionHeaders = questionPairs.map((q) => q.label);
  } else {
    // derive from first response pairs
    const keys = new Set();
    responses.forEach((r) => {
      responseToPairs(r).forEach(([label]) => keys.add(label));
    });
    questionHeaders = Array.from(keys);
  }

  const allHeaders = [...headers, ...questionHeaders];

  const rows = [allHeaders];

  for (const r of responses) {
    const alumni = r.alumni || r.Alumni || {};
    const pairs = responseToPairs(r, survey);
    const map = Object.fromEntries(pairs);

    const base = [
      r.id ?? '',
      formatDateTime(r.createdAt),
      alumni.id ?? '',
      alumni.fullName ?? '',
      alumni.email ?? '',
    ];

    const answers = questionHeaders.map((h) => map[h] ?? '');
    rows.push([...base, ...answers]);
  }
  return rows;
}

function toCsv(rows) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell ?? '');
          // escape quotes by doubling them; wrap in quotes if needed
          if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
          return s;
        })
        .join(',')
    )
    .join('\n');
}

export default SurveyResponses;
