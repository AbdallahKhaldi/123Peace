// client/src/pages/Todos.jsx
import React, { useEffect, useMemo, useState } from 'react';
import { todosAPI } from '../utils/api';
import { toast } from 'react-toastify';
import {
  ArrowPathIcon,
  CheckIcon,
  ClockIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

const DEFAULT_LIMIT = 12;
const PRIORITIES = ['URGENT', 'HIGH', 'MEDIUM', 'LOW'];

const Todos = () => {
  // list state
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // filters / paging
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [status, setStatus] = useState('open'); // open | completed | all
  const [priority, setPriority] = useState('all'); // all | URGENT | HIGH | MEDIUM | LOW
  const [assigneeId, setAssigneeId] = useState(''); // optional numeric

  // modals
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [cForm, setCForm] = useState(getEmptyCreateForm());

  // inline edit
  const [editingId, setEditingId] = useState(null);
  const [eForm, setEForm] = useState(getEmptyEditForm());
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    fetchTodos(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, status, priority, assigneeId]);

  useEffect(() => {
    fetchTodos(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  async function fetchTodos(nextPage = 1) {
    setLoading(true);
    try {
      const params = {
        page: nextPage,
        limit,
        search: debouncedSearch || undefined,
        completed:
          status === 'all' ? undefined : status === 'completed',
        priority: priority === 'all' ? undefined : priority,
        assignedToId: assigneeId ? Number(assigneeId) : undefined,
      };
      const res = await todosAPI.getAll(params);
      const data = res?.data || {};
      const list = data.todos || data.items || data.results || [];
      const count = data.total ?? data.count ?? (Array.isArray(list) ? list.length : 0);
      setItems(Array.isArray(list) ? list : []);
      setTotal(count);
      if (nextPage !== page) setPage(nextPage);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  const totalPages = useMemo(() => {
    if (!total || !limit) return 1;
    return Math.max(1, Math.ceil(total / limit));
  }, [total, limit]);

  /* ------------------ create ------------------ */

  const handleCreate = async (e) => {
    e?.preventDefault?.();
    try {
      if (!cForm.title) {
        toast.error('Title is required');
        return;
      }
      setCreating(true);
      const payload = toCreatePayload(cForm);
      await todosAPI.create(payload);
      toast.success('Task created');
      setShowCreate(false);
      setCForm(getEmptyCreateForm());
      fetchTodos(1);
    } catch (err) {
      console.error(err);
      toast.error('Create failed');
    } finally {
      setCreating(false);
    }
  };

  /* ------------------ edit ------------------ */

  const beginEdit = (t) => {
    setEditingId(t.id);
    setEForm({
      title: t.title || '',
      description: t.description || '',
      priority: t.priority || 'MEDIUM',
      dueDate: t.dueDate ? toDateInput(t.dueDate) : '',
      assignedToId: t.assignedToId ?? t.assignedTo?.id ?? '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEForm(getEmptyEditForm());
  };

  const handleSaveEdit = async (id) => {
    try {
      if (!eForm.title) {
        toast.error('Title is required');
        return;
      }
      setSavingEdit(true);
      await todosAPI.update(id, toUpdatePayload(eForm));
      toast.success('Task updated');
      cancelEdit();
      fetchTodos(page);
    } catch (err) {
      console.error(err);
      toast.error('Update failed');
    } finally {
      setSavingEdit(false);
    }
  };

  /* ------------------ toggle & delete ------------------ */

  const toggleComplete = async (id) => {
    try {
      await todosAPI.toggle(id);
      fetchTodos(page);
    } catch (err) {
      console.error(err);
      toast.error('Failed to toggle');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await todosAPI.delete(id);
      toast.success('Task deleted');
      if (items.length === 1 && page > 1) {
        setPage((p) => p - 1);
        fetchTodos(page - 1);
      } else {
        fetchTodos(page);
      }
    } catch (err) {
      console.error(err);
      toast.error('Delete failed');
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">To-Do List</h1>
          <p className="text-gray-600 mt-2">Track tasks, priorities, and due dates.</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn btn-outline inline-flex items-center gap-2" onClick={() => fetchTodos(page)}>
            <ArrowPathIcon className="w-5 h-5" />
            Refresh
          </button>
          <button className="btn btn-primary inline-flex items-center gap-2" onClick={() => setShowCreate(true)}>
            <PlusIcon className="w-5 h-5" />
            New Task
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-5">
            <label className="label">Search</label>
            <input
              className="input"
              placeholder="Search by title or description…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="lg:col-span-2">
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="open">Open</option>
              <option value="completed">Completed</option>
              <option value="all">All</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="label">Priority</label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="all">All</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="label">Assignee User ID (optional)</label>
            <input
              className="input"
              type="number"
              placeholder="e.g. 42"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-3">
          <button className="btn btn-secondary inline-flex items-center gap-2" onClick={() => fetchTodos(1)}>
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
        ) : items.length === 0 ? (
          <EmptyState
            icon="✅"
            text="No tasks found."
            ctaText="Create Task"
            onCta={() => setShowCreate(true)}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <Th className="w-12">Done</Th>
                    <Th>Title</Th>
                    <Th>Priority</Th>
                    <Th>Due</Th>
                    <Th>Assignee</Th>
                    <Th className="text-right pr-6">Actions</Th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {items.map((t) =>
                    editingId === t.id ? (
                      <EditRow
                        key={t.id}
                        form={eForm}
                        onChange={setEForm}
                        onCancel={cancelEdit}
                        onSave={() => handleSaveEdit(t.id)}
                        saving={savingEdit}
                      />
                    ) : (
                      <ViewRow
                        key={t.id}
                        todo={t}
                        onToggle={() => toggleComplete(t.id)}
                        onEdit={() => beginEdit(t)}
                        onDelete={() => handleDelete(t.id)}
                      />
                    )
                  )}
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
                  onClick={() => { setPage(1); fetchTodos(1); }}
                  disabled={page === 1}
                >
                  ⟪ First
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => { const p = Math.max(1, page - 1); setPage(p); fetchTodos(p); }}
                  disabled={page === 1}
                >
                  ‹ Prev
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => { const p = Math.min(totalPages, page + 1); setPage(p); fetchTodos(p); }}
                  disabled={page >= totalPages}
                >
                  Next ›
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => { setPage(totalPages); fetchTodos(totalPages); }}
                  disabled={page >= totalPages}
                >
                  Last ⟫
                </button>
                <div className="flex items-center gap-2">
                  <label className="label mb-0">Rows</label>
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
                <button className="btn btn-secondary inline-flex items-center gap-2" onClick={() => fetchTodos(page)} title="Refresh">
                  <ArrowPathIcon className="w-5 h-5" />
                  Refresh
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <Modal title="Create Task" onClose={() => setShowCreate(false)}>
          <form className="space-y-4" onSubmit={handleCreate}>
            <Field
              label="Title"
              value={cForm.title}
              onChange={(v) => setCForm((s) => ({ ...s, title: v }))}
              placeholder="e.g. Email follow-up to cohort 2023"
              required
            />
            <div>
              <label className="label">Description</label>
              <textarea
                className="input min-h-[96px]"
                value={cForm.description}
                onChange={(e) => setCForm((s) => ({ ...s, description: e.target.value }))}
                placeholder="Optional details"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="label">Priority</label>
                <select
                  className="input"
                  value={cForm.priority}
                  onChange={(e) => setCForm((s) => ({ ...s, priority: e.target.value }))}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <Field
                label="Due Date"
                type="date"
                value={cForm.dueDate}
                onChange={(v) => setCForm((s) => ({ ...s, dueDate: v }))}
              />
              <Field
                label="Assignee User ID (optional)"
                type="number"
                value={cForm.assignedToId}
                onChange={(v) => setCForm((s) => ({ ...s, assignedToId: v }))}
                placeholder="e.g. 42"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={creating}>
                {creating ? 'Creating…' : 'Create Task'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

/* ---------------- rows ---------------- */

const ViewRow = ({ todo, onToggle, onEdit, onDelete }) => {
  const overdue = todo.dueDate && !todo.completed && isPast(todo.dueDate);
  const badge = (
    <span className={`badge ${priorityToBadge(todo.priority)}`}>
      {todo.priority || 'MEDIUM'}
    </span>
  );

  return (
    <tr className="hover:bg-gray-50">
      <Td className="w-12">
        <button
          onClick={onToggle}
          className={`w-6 h-6 rounded border flex items-center justify-center ${todo.completed ? 'bg-green-600 border-green-600 text-white' : 'border-gray-300 text-transparent hover:text-gray-200'}`}
          title={todo.completed ? 'Mark incomplete' : 'Mark complete'}
        >
          <CheckIcon className="w-4 h-4" />
        </button>
      </Td>
      <Td>
        <div className={`font-medium ${todo.completed ? 'line-through text-gray-500' : 'text-gray-900'}`}>
          {todo.title}
        </div>
        {todo.description && (
          <div className="text-sm text-gray-600 line-clamp-2">{todo.description}</div>
        )}
      </Td>
      <Td>{badge}</Td>
      <Td>
        <div className="flex items-center gap-1">
          <ClockIcon className="w-4 h-4 text-gray-500" />
          <span className={`${overdue ? 'text-red-700 font-medium' : 'text-gray-800'}`}>
            {formatDate(todo.dueDate) || '—'}
          </span>
        </div>
      </Td>
      <Td>
        {todo.assignedTo?.fullName ? (
          <span className="text-gray-900 font-medium">{todo.assignedTo.fullName}</span>
        ) : todo.assignedToId ? (
          <span className="text-gray-700">User #{todo.assignedToId}</span>
        ) : (
          <span className="text-gray-500">Unassigned</span>
        )}
      </Td>
      <Td className="text-right">
        <button className="btn btn-outline inline-flex items-center gap-2 mr-2" onClick={onEdit}>
          <PencilSquareIcon className="w-4 h-4" />
          Edit
        </button>
        <button className="btn btn-danger inline-flex items-center gap-2" onClick={onDelete}>
          <TrashIcon className="w-4 h-4" />
          Delete
        </button>
      </Td>
    </tr>
  );
};

const EditRow = ({ form, onChange, onCancel, onSave, saving }) => {
  return (
    <tr className="bg-gray-50">
      <Td className="w-12">
        <span className="text-xs text-gray-500">Edit</span>
      </Td>
      <Td>
        <input
          className="input"
          placeholder="Title"
          value={form.title}
          onChange={(e) => onChange((s) => ({ ...s, title: e.target.value }))}
        />
        <textarea
          className="input mt-2 min-h-[64px]"
          placeholder="Description"
          value={form.description}
          onChange={(e) => onChange((s) => ({ ...s, description: e.target.value }))}
        />
      </Td>
      <Td>
        <select
          className="input"
          value={form.priority}
          onChange={(e) => onChange((s) => ({ ...s, priority: e.target.value }))}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </Td>
      <Td>
        <input
          className="input"
          type="date"
          value={form.dueDate}
          onChange={(e) => onChange((s) => ({ ...s, dueDate: e.target.value }))}
        />
      </Td>
      <Td>
        <input
          className="input"
          type="number"
          placeholder="Assignee User ID"
          value={form.assignedToId}
          onChange={(e) => onChange((s) => ({ ...s, assignedToId: e.target.value === '' ? '' : Number(e.target.value) }))}
        />
      </Td>
      <Td className="text-right">
        <button className="btn btn-outline mr-2" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={onSave} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </button>
      </Td>
    </tr>
  );
};

/* ---------------- shared UI ---------------- */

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

const Th = ({ children, className = '' }) => (
  <th className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${className}`}>
    {children}
  </th>
);

const Td = ({ children, className = '' }) => (
  <td className={`px-6 py-4 whitespace-nowrap text-sm text-gray-900 ${className}`}>{children}</td>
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

function getEmptyCreateForm() {
  return {
    title: '',
    description: '',
    priority: 'MEDIUM',
    dueDate: '',
    assignedToId: '',
  };
}
function getEmptyEditForm() {
  return {
    title: '',
    description: '',
    priority: 'MEDIUM',
    dueDate: '',
    assignedToId: '',
  };
}

function toCreatePayload(f) {
  const p = {
    title: f.title,
    description: f.description || undefined,
    priority: f.priority || 'MEDIUM',
  };
  if (f.dueDate) p.dueDate = new Date(f.dueDate).toISOString();
  if (f.assignedToId !== '' && f.assignedToId != null) p.assignedToId = Number(f.assignedToId);
  return p;
}
function toUpdatePayload(f) {
  const p = {
    title: f.title,
    description: f.description || undefined,
    priority: f.priority || 'MEDIUM',
  };
  if (f.dueDate) p.dueDate = new Date(f.dueDate).toISOString();
  else p.dueDate = null; // allow clearing
  if (f.assignedToId === '' || f.assignedToId == null) p.assignedToId = null;
  else p.assignedToId = Number(f.assignedToId);
  return p;
}

function toDateInput(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    // yyyy-mm-dd
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString();
    return iso.slice(0, 10);
  } catch {
    return '';
  }
}

function isPast(dateLike) {
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return false;
    const today = new Date();
    return d < new Date(today.getFullYear(), today.getMonth(), today.getDate());
  } catch {
    return false;
  }
}

function formatDate(dateLike) {
  if (!dateLike) return '';
  try {
    const d = new Date(dateLike);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString();
  } catch {
    return '';
  }
}

function priorityToBadge(p) {
  switch (p) {
    case 'URGENT':
      return 'badge-danger';
    case 'HIGH':
      return 'badge-warning';
    case 'MEDIUM':
      return 'badge-primary';
    case 'LOW':
    default:
      return 'badge-gray';
  }
}

export default Todos;
