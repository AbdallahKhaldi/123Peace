// client/src/pages/Alumni.jsx
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { alumniAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowUpTrayIcon,
  FunnelIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  PlusIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_LIMIT = 20;

const Alumni = () => {
  const navigate = useNavigate();

  // Table & data state
  const [alumni, setAlumni] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [total, setTotal] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    cohort: '',
    city: '',
    doNotContact: 'any', // any | true | false
    hasEmail: 'any', // any | true | false
    hasPhone: 'any', // any | true | false
  });

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState(getEmptyForm());

  // CSV import
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, filters, /* search debounced below */]);

  // Debounce search so we don't fetch on every keystroke
  const debouncedSearch = useDebounce(search, 400);
  useEffect(() => {
    setPage(1);
    fetchData(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  async function fetchData(nextPage = page) {
    setLoading(true);
    try {
      const params = {
        page: nextPage,
        limit,
        search: debouncedSearch || undefined,
        cohort: filters.cohort || undefined,
        city: filters.city || undefined,
        doNotContact:
          filters.doNotContact === 'any'
            ? undefined
            : filters.doNotContact === 'true',
        hasEmail:
          filters.hasEmail === 'any'
            ? undefined
            : filters.hasEmail === 'true',
        hasPhone:
          filters.hasPhone === 'any'
            ? undefined
            : filters.hasPhone === 'true',
      };

      const res = await alumniAPI.getAll(params);
      // Try to normalize typical shapes
      const data = res?.data;
      const list = data?.alumni || data?.items || data?.results || [];
      const totalCount =
        data?.total ??
        data?.count ??
        (Array.isArray(list) ? list.length : 0);

      setAlumni(list);
      setTotal(totalCount);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load alumni');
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

  const handleOpenEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      fullName: item.fullName || '',
      email: item.email || '',
      phone: item.phone || '',
      cohort: item.cohort || '',
      city: item.city || '',
      doNotContact: !!item.doNotContact,
      lastContacted: item.lastContacted ? item.lastContacted.substring(0, 10) : '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (!formData.fullName) {
        toast.error('Full name is required');
        return;
      }
      if (editingId) {
        await alumniAPI.update(editingId, formData);
        toast.success('Alumni updated');
      } else {
        await alumniAPI.create(formData);
        toast.success('Alumni created');
      }
      setShowModal(false);
      fetchData(1);
      setPage(1);
    } catch (err) {
      console.error(err);
      toast.error('Save failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this alumni record?')) return;
    try {
      await alumniAPI.delete(id);
      toast.success('Deleted');
      // if last on page, move back one page when needed
      if (alumni.length === 1 && page > 1) {
        setPage((p) => p - 1);
        fetchData(page - 1);
      } else {
        fetchData();
      }
    } catch (err) {
      console.error(err);
      toast.error('Delete failed');
    }
  };

  const handleExport = async () => {
    try {
      const res = await alumniAPI.exportCSV();
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'alumni_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error(err);
      toast.error('Export failed');
    }
  };

  const handleImportClick = () => fileInputRef.current?.click();

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await alumniAPI.importCSV(file);
      const imported =
        res?.data?.imported ?? res?.data?.count ?? 'some';
      toast.success(`Imported ${imported} records`);
      fetchData(1);
      setPage(1);
    } catch (err) {
      console.error(err);
      toast.error('Import failed');
    } finally {
      e.target.value = '';
    }
  };

  const onRowClick = (id) => navigate(`/alumni/${id}`);

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Alumni</h1>
            <p className="text-gray-600 mt-2">
              Manage alumni records, filter, import/export, and view profiles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleOpenCreate} className="btn btn-primary inline-flex items-center gap-2">
              <PlusIcon className="w-5 h-5" />
              Add Alumni
            </button>
            <button onClick={handleExport} className="btn btn-outline inline-flex items-center gap-2">
              <ArrowDownTrayIcon className="w-5 h-5" />
              Export CSV
            </button>
            <button onClick={handleImportClick} className="btn btn-outline inline-flex items-center gap-2">
              <ArrowUpTrayIcon className="w-5 h-5" />
              Import CSV
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleImport}
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-end">
          <div className="flex-1">
            <label className="label">Search</label>
            <div className="relative">
              <MagnifyingGlassIcon className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
              <input
                className="input pl-10"
                placeholder="Search by name, email, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="w-full lg:w-40">
            <label className="label">Cohort</label>
            <input
              className="input"
              placeholder="e.g. 2023"
              value={filters.cohort}
              onChange={(e) => setFilters({ ...filters, cohort: e.target.value })}
            />
          </div>

          <div className="w-full lg:w-44">
            <label className="label">City</label>
            <input
              className="input"
              placeholder="e.g. Haifa"
              value={filters.city}
              onChange={(e) => setFilters({ ...filters, city: e.target.value })}
            />
          </div>

          <div className="w-full lg:w-44">
            <label className="label">Do Not Contact</label>
            <select
              className="input"
              value={filters.doNotContact}
              onChange={(e) => setFilters({ ...filters, doNotContact: e.target.value })}
            >
              <option value="any">Any</option>
              <option value="false">Allowed</option>
              <option value="true">DNC</option>
            </select>
          </div>

          <div className="w-full lg:w-44">
            <label className="label">Has Email</label>
            <select
              className="input"
              value={filters.hasEmail}
              onChange={(e) => setFilters({ ...filters, hasEmail: e.target.value })}
            >
              <option value="any">Any</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>

          <div className="w-full lg:w-44">
            <label className="label">Has Phone</label>
            <select
              className="input"
              value={filters.hasPhone}
              onChange={(e) => setFilters({ ...filters, hasPhone: e.target.value })}
            >
              <option value="any">Any</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>

          <div className="w-full lg:w-40">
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

          <div className="w-full lg:w-36">
            <label className="label opacity-0">Apply</label>
            <button
              className="btn btn-secondary w-full inline-flex items-center justify-center gap-2"
              onClick={() => {
                setPage(1);
                fetchData(1);
              }}
              title="Apply filters"
            >
              <FunnelIcon className="w-5 h-5" />
              Apply
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="spinner border-primary-600"></div>
          </div>
        ) : alumni.length === 0 ? (
          <EmptyState onAdd={handleOpenCreate} onRefresh={() => fetchData()} />
        ) : (
          <>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <Th>Name</Th>
                  <Th>Email</Th>
                  <Th>Phone</Th>
                  <Th>Cohort</Th>
                  <Th>City</Th>
                  <Th>Last Contacted</Th>
                  <Th className="text-center">DNC</Th>
                  <Th className="text-right pr-6">Actions</Th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {alumni.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <Td>
                      <button
                        className="text-primary-600 hover:underline font-medium text-left"
                        onClick={() => onRowClick(a.id)}
                        title="Open profile"
                      >
                        {a.fullName || '—'}
                      </button>
                    </Td>
                    <Td>{a.email || '—'}</Td>
                    <Td>{a.phone || '—'}</Td>
                    <Td>{a.cohort || '—'}</Td>
                    <Td>{a.city || '—'}</Td>
                    <Td>{formatDate(a.lastContacted)}</Td>
                    <Td className="text-center">
                      <span className={`badge ${a.doNotContact ? 'badge-danger' : 'badge-success'}`}>
                        {a.doNotContact ? 'DNC' : 'OK'}
                      </span>
                    </Td>
                    <Td className="text-right">
                      <div className="flex items-center justify-end gap-2 pr-1">
                        <button
                          className="btn btn-outline inline-flex items-center gap-2"
                          onClick={() => handleOpenEdit(a)}
                          title="Edit"
                        >
                          <PencilSquareIcon className="w-4 h-4" />
                          Edit
                        </button>
                        <button
                          className="btn btn-danger"
                          onClick={() => handleDelete(a.id)}
                          title="Delete"
                        >
                          Delete
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>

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
                  onClick={() => {
                    setPage(1);
                    fetchData(1);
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
                    fetchData(p);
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
                    fetchData(p);
                  }}
                  disabled={page >= totalPages}
                >
                  Next ›
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => {
                    setPage(totalPages);
                    fetchData(totalPages);
                  }}
                  disabled={page >= totalPages}
                >
                  Last ⟫
                </button>
                <button
                  className="btn btn-secondary inline-flex items-center gap-2"
                  onClick={() => fetchData()}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-gray-900 bg-opacity-50"
            onClick={() => setShowModal(false)}
          />
          <div className="relative z-10 w-full max-w-xl card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900">
                {editingId ? 'Edit Alumni' : 'Add Alumni'}
              </h3>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => setShowModal(false)}>
                <XMarkIcon className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Full Name</label>
                <input
                  className="input"
                  name="fullName"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="e.g. Abdallah Khaldi"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Email</label>
                  <input
                    className="input"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="name@example.com"
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    className="input"
                    name="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+972-5x-xxxxxxx"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Cohort</label>
                  <input
                    className="input"
                    name="cohort"
                    value={formData.cohort}
                    onChange={(e) => setFormData({ ...formData, cohort: e.target.value })}
                    placeholder="e.g. 2024"
                  />
                </div>
                <div>
                  <label className="label">City</label>
                  <input
                    className="input"
                    name="city"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="e.g. Haifa"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Last Contacted</label>
                  <input
                    className="input"
                    type="date"
                    value={formData.lastContacted}
                    onChange={(e) => setFormData({ ...formData, lastContacted: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Do Not Contact</label>
                  <select
                    className="input"
                    value={String(formData.doNotContact)}
                    onChange={(e) =>
                      setFormData({ ...formData, doNotContact: e.target.value === 'true' })
                    }
                  >
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </div>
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
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------- helpers & tiny components ---------- */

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

const EmptyState = ({ onAdd, onRefresh }) => (
  <div className="flex flex-col items-center justify-center py-16">
    <div className="text-4xl mb-2">🗂️</div>
    <p className="text-gray-600 mb-4">No alumni found.</p>
    <div className="flex items-center gap-2">
      <button className="btn btn-primary inline-flex items-center gap-2" onClick={onAdd}>
        <PlusIcon className="w-5 h-5" />
        Add Alumni
      </button>
      <button className="btn btn-outline inline-flex items-center gap-2" onClick={onRefresh}>
        <ArrowPathIcon className="w-5 h-5" />
        Refresh
      </button>
    </div>
  </div>
);

// Simple debounce hook
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default Alumni;
