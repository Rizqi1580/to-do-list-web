'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { todoApi, Todo } from '../../../lib/api';
import TodoForm from '../../../components/TodoForm';
import TodoList from '../../../components/TodoList';

export default function DashboardPage() {
  const router = useRouter();
  const { user, logout, token, isLoading } = useAuth();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  // pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  // detail modal
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // MOBILE MENU state + logout handler
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!token && !isLoading) {
      router.push('/login');
      return;
    }
    if (token) loadTodos(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, page, isLoading]);

  async function loadTodos(p = 1) {
    setLoading(true);
    try {
      const res = await todoApi.getAll(p, limit); // returns { data, meta }
      setTodos(res.data);
      setTotal(res.meta.total);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(data: { title: string; description?: string; priority?: any; dueDate?: string; category?: string }) {
    try {
      await todoApi.create(data);
      // reload current page
      loadTodos(page);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleToggle(id: number, isDone: boolean) {
    try {
      await todoApi.update(id, { isDone: !isDone });
      setTodos((t) => t.map((x) => (x.id === id ? { ...x, isDone: !isDone } : x)));
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Hapus todo ini?')) return;
    try {
      await todoApi.remove(id);
      // reload page (if last item on page removed, you might want to adjust page)
      loadTodos(page);
    } catch (err) {
      console.error(err);
    }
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

  const filtered = todos.filter((t) =>
    filter === 'all' ? true : filter === 'active' ? !t.isDone : t.isDone
  );

  const stats = {
    total,
    active: todos.filter((t) => !t.isDone).length,
    completed: todos.filter((t) => t.isDone).length,
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  function handleLogout() {
    logout();
    router.push('/login');
  }

  return (
    <div className="min-h-full bg-gray-100">
      {/* Navbar */}
      <nav className="bg-gray-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center">
              <div className="shrink-0">
                <div className="text-white font-bold text-lg">TODO</div>
              </div>
              <div className="hidden md:block">
                <div className="ml-10 flex items-baseline space-x-4">
                  <a
                    href="#"
                    aria-current="page"
                    className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white"
                  >
                    Dashboard
                  </a>
                </div>
              </div>
            </div>

            {/* Desktop: User info + Logout */}
            <div className="hidden md:block">
              <div className="ml-4 flex items-center md:ml-6">
                <div className="text-sm text-gray-400 mr-6">{user?.email}</div>
                <button
                  onClick={handleLogout}
                  type="button"
                  className="rounded-md px-3 py-2 text-sm font-medium text-gray-300 hover:bg-white/5 hover:text-white"
                >
                  Logout
                </button>
              </div>
            </div>

            {/* Mobile: Hamburger menu button */}
            <div className="flex md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                type="button"
                className="relative inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              >
                <span className="sr-only">Open main menu</span>
                {!mobileMenuOpen ? (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="size-6"
                  >
                    <path d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    className="size-6"
                  >
                    <path d="M6 18 18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="block md:hidden">
            <div className="space-y-1 px-2 pt-2 pb-3 sm:px-3">
              <a
                href="#"
                className="block rounded-md bg-gray-900 px-3 py-2 text-base font-medium text-white"
              >
                Dashboard
              </a>
            </div>
            <div className="border-t border-white/10 pt-4 pb-3">
              <div className="px-5">
                <div className="text-base/5 font-medium text-white">{user?.email}</div>
              </div>
              <div className="mt-3 space-y-1 px-2">
                <button
                  onClick={handleLogout}
                  className="block w-full text-left rounded-md px-3 py-2 text-base font-medium text-gray-400 hover:bg-white/5 hover:text-white"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Header */}
      <header className="relative bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
        </div>
      </header>

      {/* Main Content */}
      <main>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-8">
            <div className="rounded-lg bg-white px-4 py-6 shadow">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">Total Todos</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
                <div className="flex-shrink-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-indigo-500">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white px-4 py-6 shadow">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">Active</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.active}</p>
                </div>
                <div className="flex-shrink-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-yellow-500">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white px-4 py-6 shadow">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">Completed</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
                </div>
                <div className="flex-shrink-0">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-green-500">
                    <svg className="h-6 w-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Todo Section */}
          <div className="rounded-lg bg-white shadow">
            <div className="px-4 py-6 sm:px-6">
              <h2 className="text-lg font-medium text-gray-900 mb-6">Create New Todo</h2>
              <TodoForm onSubmit={handleCreate} />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="mt-6 flex gap-2 border-b border-gray-200">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                filter === 'all'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All ({todos.length})
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                filter === 'active'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Active ({stats.active})
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                filter === 'completed'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Completed ({stats.completed})
            </button>
          </div>

          {/* Todo List */}
          <div className="mt-6 rounded-lg bg-white shadow">
            {loading ? (
              <div className="px-4 py-12 text-center">
                <svg
                  className="mx-auto h-12 w-12 animate-spin text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
                <p className="mt-4 text-gray-500">Loading todos...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <p className="mt-4 text-gray-500">No todos found</p>
              </div>
            ) : (
              <TodoList todos={filtered} onToggle={handleToggle} onDelete={handleDelete} onSelect={showDetails} />
            )}
          </div>

          {/* Pagination controls */}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Showing page {page} of {totalPages} — {total} items
            </div>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1 rounded bg-white border disabled:opacity-50">
                Prev
              </button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="px-3 py-1 rounded bg-white border disabled:opacity-50">
                Next
              </button>
            </div>
          </div>

          {/* Detail modal */}
          {selectedTodo && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="max-w-2xl w-full bg-white rounded shadow p-6">
                <div className="flex justify-between items-start">
                  <h3 className="text-xl font-semibold">{selectedTodo.title}</h3>
                  <button onClick={() => setSelectedTodo(null)} className="text-gray-500">Close</button>
                </div>
                <div className="mt-4 text-sm text-gray-700">
                  <p>{selectedTodo.description}</p>
                  <p className="mt-2">Priority: {selectedTodo.priority}</p>
                  {selectedTodo.category && <p>Category: {selectedTodo.category}</p>}
                  {selectedTodo.dueDate && <p>Due: {new Date(selectedTodo.dueDate).toLocaleString()}</p>}
                  <p className="mt-4 text-xs text-gray-400">Created: {new Date(selectedTodo.createdAt).toLocaleString()}</p>
                </div>
                <div className="mt-4 flex gap-2 justify-end">
                  <button onClick={() => setSelectedTodo(null)} className="px-3 py-1 rounded bg-gray-100">Close</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}