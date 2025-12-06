'use client';
import { useEffect, useState } from "react";
import { useAuth } from "../../../context/AuthContext";
import { todoApi, Priority, Todo } from "../../../lib/api";
import Navbar from "../../../components/Navbar";
import { getCategories, addCategory, removeCategory } from "../../../lib/categories";

export default function TasksPage() {
  const { token } = useAuth();

  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState<string>("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<"all" | "active" | "completed">("all");
  const [dueBefore, setDueBefore] = useState("");
  const [dueAfter, setDueAfter] = useState("");

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(false);

  const [categories, setCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState("");

  const [upcoming, setUpcoming] = useState<Todo[]>([]);
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    setCategories(getCategories());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (token) loadResults(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page]);

  async function loadResults(p = 1) {
    setLoading(true);
    try {
      const filters: Record<string, any> = {};
      if (search) filters.search = search;
      if (priority) filters.priority = priority;
      if (category) filters.category = category;
      if (status) filters.status = status;
      if (dueBefore) filters.dueBefore = new Date(dueBefore).toISOString();
      if (dueAfter) filters.dueAfter = new Date(dueAfter).toISOString();

      const res = await todoApi.getAll(p, limit, filters);
      setTodos(res.data);
      setTotal(res.meta.total);
    } catch (err: any) {
      // Log axios response payload if available to see server error details
      console.error('Failed to load todos', err?.response?.status, err?.response?.data ?? err?.message ?? err);
    } finally {
      setLoading(false);
    }
  }

  function applyFilters() {
    setPage(1);
    loadResults(1);
  }

  function clearFilters() {
    setSearch("");
    setPriority("");
    setCategory("");
    setStatus("all");
    setDueBefore("");
    setDueAfter("");
    setPage(1);
    loadResults(1);
  }

  async function showDetails(id: number) {
    setDetailLoading(true);
    try {
      const res = await todoApi.getOne(id);
      setSelectedTodo(res);
    } catch (err) {
      console.error(err);
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleDeleteAttachment(todoId: number, fileUrl: string) {
    if (!confirm('Delete this file?')) return;
    try {
      await todoApi.deleteAttachment(todoId, fileUrl);
      const updated = await todoApi.getOne(todoId);
      setSelectedTodo(updated);
      loadTodos(page);
      loadUpcoming();
    } catch (err) {
      console.error(err);
      alert('Failed to delete attachment');
    }
  }

  function getFileIcon(url: string) {
    const ext = url.split('.').pop()?.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp', 'bmp'].includes(ext || '')) {
      return '🖼️';
    }
    if (ext === 'pdf') return '📄';
    if (['doc', 'docx'].includes(ext || '')) return '📝';
    if (['xls', 'xlsx'].includes(ext || '')) return '📊';
    if (ext === 'txt') return '📃';
    return '📎';
  }

  function getFileName(url: string) {
    return decodeURIComponent(url.split('/').pop() || 'file');
  }

  const filteredUpcoming = upcoming.filter((t) =>
    filter === 'all' ? true : filter === 'active' ? !t.isDone : t.isDone
  );

  const stats = {
    total,
    active: todos.filter((t) => !t.isDone).length,
    completed: todos.filter((t) => t.isDone).length,
  };

  async function handleToggle(id: number, isDone: boolean) {
    try {
      await todoApi.update(id, { isDone: !isDone });
      loadResults(page);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Hapus todo ini?")) return;
    try {
      await todoApi.remove(id);
      loadResults(page);
    } catch (err) {
      console.error(err);
    }
  }

  // edit modal state
  const [editing, setEditing] = useState<Todo | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPriority, setEditPriority] = useState<Priority | string>(Priority.MEDIUM);
  const [editDueDate, setEditDueDate] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editLoading, setEditLoading] = useState(false);

  function toInputDatetime(iso?: string) {
    if (!iso) return "";
    const d = new Date(iso);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  }

  function openEdit(t: Todo) {
    setEditing(t);
    setEditTitle(t.title || "");
    setEditDescription(t.description || "");
    setEditPriority(t.priority || Priority.MEDIUM);
    setEditDueDate(toInputDatetime(t.dueDate || undefined));
    setEditCategory(t.category || "");
  }

  function closeEdit() {
    setEditing(null);
    setEditTitle("");
    setEditDescription("");
    setEditPriority(Priority.MEDIUM);
    setEditDueDate("");
    setEditCategory("");
    setEditLoading(false);
  }

  async function submitEdit() {
    if (!editing) return;
    if (!editTitle.trim()) {
      alert("Title required");
      return;
    }
    setEditLoading(true);
    try {
      let dueDateISO: string | undefined = undefined;
      if (editDueDate) dueDateISO = new Date(editDueDate).toISOString();

      // Only accept existing category (or none)
      const finalCategory = editCategory || undefined;

      await todoApi.update(editing.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
        priority: editPriority,
        dueDate: dueDateISO,
        category: finalCategory,
      });

      closeEdit();
      loadResults(page);
    } catch (err) {
      console.error(err);
    } finally {
      setEditLoading(false);
    }
  }

  function handleAddCategory() {
    const v = newCategory.trim();
    if (!v) return;
    addCategory(v);
    setCategories(getCategories());
    setNewCategory("");
  }

  function handleRemoveCategory(c: string) {
    if (!confirm(`Hapus kategori "${c}"?`)) return;
    removeCategory(c);
    setCategories(getCategories());
    if (category === c) setCategory("");
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));

  function priorityColor(p: Priority | string) {
    if (p === Priority.HIGH) return "bg-red-600";
    if (p === Priority.MEDIUM) return "bg-yellow-500 text-black";
    return "bg-gray-500";
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      {/* HEADER */}
      <header className="relative bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Tasks</h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main>
        <div className="max-w-7xl mx-auto px-4 py-6 sm:px-6 lg:px-8">

          {/* Filters + Category manager */}
          <div className="bg-white p-4 rounded shadow mb-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-gray-700">Search</label>
                <input value={search} onChange={(e) => setSearch(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2" placeholder="Search by title or description" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2">
                  <option value="">All</option>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2">
                  <option value="">All</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Status</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as any)} className="mt-1 block w-full rounded-md border px-3 py-2">
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Due After</label>
                <input type="date" value={dueAfter} onChange={(e) => setDueAfter(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Due Before</label>
                <input type="date" value={dueBefore} onChange={(e) => setDueBefore(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2" />
              </div>
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={applyFilters} className="px-4 py-2 bg-indigo-600 text-white rounded">Apply</button>
              <button onClick={clearFilters} className="px-4 py-2 bg-gray-100 rounded">Clear</button>
            </div>

            {/* Category manager */}
            <div className="mt-4 border-t pt-4">
              <div className="flex items-center gap-2">
                <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="New category" className="rounded-md border px-3 py-2" />
                <button onClick={handleAddCategory} className="px-3 py-2 bg-indigo-600 text-white rounded">Add Category</button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {categories.length === 0 ? (
                  <span className="text-sm text-gray-500">No categories yet</span>
                ) : categories.map((c) => (
                  <span key={c} className="inline-flex items-center gap-2 bg-gray-100 px-2 py-1 rounded">
                    <span className="text-sm">{c}</span>
                    <button onClick={() => handleRemoveCategory(c)} className="text-xs text-red-600 px-1">Delete</button>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Cards grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full bg-white rounded shadow p-6 text-center">Loading...</div>
            ) : todos.length === 0 ? (
              <div className="col-span-full bg-white rounded shadow p-6 text-center">No tasks found</div>
            ) : (
              todos.map((t) => (
                <div key={t.id} className="rounded-lg bg-gray-800 text-white shadow p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">{t.title}</h3>
                        <p className="text-sm text-gray-300 mt-1 line-clamp-2">{t.description ?? ""}</p>
                      </div>
                      <div className="ml-3 flex flex-col items-end">
                        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${priorityColor(t.priority)}`}>
                          {t.priority}
                        </span>
                        <div className="mt-2 text-xs text-gray-400">{t.isDone ? "Done" : "Open"}</div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-sm text-gray-300">
                      <div>
                        {t.category && <span className="inline-block bg-white/6 px-2 py-0.5 rounded">{t.category}</span>}
                      </div>
                      <div>
                        {t.dueDate ? <span>Due: {new Date(t.dueDate).toLocaleDateString()}</span> : <span className="text-gray-500">No due</span>}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button onClick={() => showDetails(t.id)} className="flex-1 rounded bg-white/8 px-3 py-2 text-sm text-white hover:bg-white/12">Details</button>
                    <button onClick={() => handleToggle(t.id, t.isDone)} className="flex-1 rounded bg-indigo-600 px-3 py-2 text-sm text-white hover:bg-indigo-500">{t.isDone ? "Reopen" : "Complete"}</button>
                    <button onClick={() => openEdit(t)} className="flex-1 rounded bg-yellow-500 px-3 py-2 text-sm text-white hover:bg-yellow-400">Edit</button>
                    <button onClick={() => handleDelete(t.id)} className="flex-1 rounded bg-red-600 px-3 py-2 text-sm text-white hover:bg-red-500">Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-600">Page {page} of {totalPages} — {total} items</div>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded bg-white border disabled:opacity-50">Prev</button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1 rounded bg-white border disabled:opacity-50">Next</button>
            </div>
          </div>
        </div>
      </main>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl bg-white rounded shadow p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Edit Task</h3>
              <button onClick={closeEdit} className="text-gray-500">Close</button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Title</label>
                <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Description</label>
                <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={3} className="mt-1 block w-full rounded-md border px-3 py-2" />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Priority</label>
                  <select value={editPriority} onChange={(e) => setEditPriority(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2">
                    <option value={Priority.LOW}>Low</option>
                    <option value={Priority.MEDIUM}>Medium</option>
                    <option value={Priority.HIGH}>High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Due Date</label>
                  <input type="datetime-local" value={editDueDate} onChange={(e) => setEditDueDate(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">Category</label>
                  <select value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="mt-1 block w-full rounded-md border px-3 py-2">
                    <option value="">None</option>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <button onClick={closeEdit} className="px-4 py-2 bg-gray-100 rounded">Cancel</button>
                <button onClick={submitEdit} disabled={editLoading} className="px-4 py-2 bg-indigo-600 text-white rounded">{editLoading ? "Saving..." : "Save"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Detail Modal */}
      {selectedTodo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-w-3xl w-full bg-white rounded-lg shadow-xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-start">
              <h3 className="text-xl font-semibold text-gray-900">{selectedTodo.title}</h3>
              <button onClick={() => setSelectedTodo(null)} className="text-gray-400 hover:text-gray-600 transition">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="px-6 py-4 overflow-y-auto flex-1">
              <div className="space-y-4">
                {selectedTodo.description && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-1">Description</h4>
                    <p className="text-sm text-gray-600">{selectedTodo.description}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-semibold text-gray-700">Priority:</span>{' '}
                    <span className="text-gray-600">{selectedTodo.priority}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-gray-700">Status:</span>{' '}
                    <span className={selectedTodo.isDone ? 'text-green-600' : 'text-yellow-600'}>
                      {selectedTodo.isDone ? 'Completed' : 'Active'}
                    </span>
                  </div>
                  {selectedTodo.category && (
                    <div>
                      <span className="font-semibold text-gray-700">Category:</span>{' '}
                      <span className="text-gray-600">{selectedTodo.category}</span>
                    </div>
                  )}
                  {selectedTodo.dueDate && (
                    <div>
                      <span className="font-semibold text-gray-700">Due:</span>{' '}
                      <span className="text-gray-600">{new Date(selectedTodo.dueDate).toLocaleString()}</span>
                    </div>
                  )}
                </div>

                {selectedTodo.attachments && selectedTodo.attachments.length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">
                      📎 Attachments ({selectedTodo.attachments.length})
                    </h4>
                    <div className="space-y-2">
                      {selectedTodo.attachments.map((fileUrl, index) => (
                        <div key={index} className="flex items-center justify-between bg-gray-50 px-4 py-3 rounded-lg border hover:border-indigo-300 transition">
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <span className="text-2xl flex-shrink-0">{getFileIcon(fileUrl)}</span>
                            <span className="text-sm text-gray-700 truncate font-medium">{getFileName(fileUrl)}</span>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                            <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded hover:bg-indigo-700 transition">
                              View
                            </a>
                            <a href={fileUrl} download className="px-3 py-1.5 text-xs font-medium bg-green-600 text-white rounded hover:bg-green-700 transition">
                              Download
                            </a>
                            <button onClick={() => handleDeleteAttachment(selectedTodo.id, fileUrl)} className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded hover:bg-red-700 transition">
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-xs text-gray-400 border-t pt-4">
                  Created: {new Date(selectedTodo.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white border-t px-6 py-4 flex gap-2 justify-end">
              <button onClick={() => setSelectedTodo(null)} className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 transition font-medium text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}