'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { todoApi, Todo } from '../../../lib/api';
import TodoForm from '../../../components/TodoForm';
import TodoList from '../../../components/TodoList';
import Navbar from '../../../components/Navbar';
import { getCategories, addCategory } from '../../../lib/categories';

export default function DashboardPage() {
  const router = useRouter();
  const { user, logout, token, isLoading } = useAuth();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const [categories, setCategories] = useState<string[]>([]);
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  // pagination (keperluan statistik / full list, tapi we show only 3 nearest on dashboard)
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);

  // upcoming (3 nearest)
  const [upcoming, setUpcoming] = useState<Todo[]>([]);
  const [upcomingLoading, setUpcomingLoading] = useState(false);

  // detail modal
  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (!token && !isLoading) {
      router.push('/login');
      return;
    }
    if (token) {
      loadTodos(page);
      loadUpcoming();
      setCategories(getCategories());
    }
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

  async function loadUpcoming() {
    setUpcomingLoading(true);
    try {
      const res = await todoApi.getAll(1, 100);
      const items: Todo[] = res.data || [];
      const sortedWithDue = items
        .filter((t) => t.dueDate)
        .sort((a, b) => new Date(a.dueDate as string).getTime() - new Date(b.dueDate as string).getTime())
        .slice(0, 3);
      setUpcoming(sortedWithDue);
    } catch (err) {
      console.error(err);
    } finally {
      setUpcomingLoading(false);
    }
  }

  async function handleCreate(data: { title: string; description?: string; priority?: any; dueDate?: string; category?: string }) {
    try {
      await todoApi.create(data);
      // reload both lists so stats and upcoming are up-to-date
      loadTodos(page);
      loadUpcoming();
      setCategories(getCategories());
    } catch (err) {
      console.error(err);
    }
  }

  function handleAddCategory() {
    const v = newCategory.trim();
    if (!v) return;
    addCategory(v);
    setCategories(getCategories());
    setNewCategory('');
    setShowAddCat(false);
  }

  async function handleToggle(id: number, isDone: boolean) {
    try {
      await todoApi.update(id, { isDone: !isDone });
      setTodos((t) => t.map((x) => (x.id === id ? { ...x, isDone: !isDone } : x)));
      loadUpcoming();
    } catch (err) {
      console.error(err);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Hapus todo ini?')) return;
    try {
      await todoApi.remove(id);
      loadTodos(page);
      loadUpcoming();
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

  const filteredUpcoming = upcoming.filter((t) =>
    filter === 'all' ? true : filter === 'active' ? !t.isDone : t.isDone
  );

  const stats = {
    total,
    active: todos.filter((t) => !t.isDone).length,
    completed: todos.filter((t) => t.isDone).length,
  };

  // We no longer show pagination controls for dashboard (only 3 upcoming)
  return (
    <div className="min-h-full bg-gray-100">
      {/* Navbar */}
      <Navbar />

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
            <div className="px-4 py-6 sm:px-6 flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900 mb-0">Create New Todo</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => setShowAddCat(true)} className="px-3 py-2 bg-gray-100 rounded">Add Category</button>
                <span className="text-sm text-gray-500">{categories.length} categories</span>
              </div>
            </div>

            <div className="px-4 pb-6 sm:px-6">
              <TodoForm onSubmit={handleCreate} categories={categories} />
            </div>
          </div>

          {/* Filter Tabs (apply to the shown upcoming list) */}
          <div className="mt-6 flex gap-2 border-b border-gray-200">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                filter === 'all'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              All ({stats.total})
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

          {/* Upcoming (3 nearest) */}
          <div className="mt-6 rounded-lg bg-white shadow">
            {upcomingLoading ? (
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
                <p className="mt-4 text-gray-500">Loading upcoming todos...</p>
              </div>
            ) : filteredUpcoming.length === 0 ? (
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
                <p className="mt-4 text-gray-500">No upcoming todos</p>
              </div>
            ) : (
              <TodoList todos={filteredUpcoming} onToggle={handleToggle} onDelete={handleDelete} onSelect={showDetails} />
            )}
          </div>

          {/* Note: pagination controls hidden on dashboard since we only show 3 nearest here */}
        </div>
      </main>

      {/* Add Category Modal */}
      {showAddCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white rounded shadow p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Add Category</h3>
              <button onClick={() => setShowAddCat(false)} className="text-gray-500">Close</button>
            </div>

            <div className="mt-4">
              <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Category name" className="w-full rounded-md border px-3 py-2" />
              <div className="mt-4 flex justify-end gap-2">
                <button onClick={() => setShowAddCat(false)} className="px-3 py-2 bg-gray-100 rounded">Cancel</button>
                <button onClick={handleAddCategory} className="px-3 py-2 bg-indigo-600 text-white rounded">Add</button>
              </div>
            </div>
          </div>
        </div>
      )}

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
  );
}