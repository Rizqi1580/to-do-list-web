'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { todoApi, Todo } from '../../../lib/api';
import TodoForm from '../../../components/TodoForm';
import Navbar from '../../../components/Navbar';
import { getCategories, addCategory } from '../../../lib/categories';

export default function DashboardPage() {
  const router = useRouter();
  const { user, logout, token, isLoading } = useAuth();
  const [categories, setCategories] = useState<string[]>([]);
  const [showAddCat, setShowAddCat] = useState(false);
  const [newCategory, setNewCategory] = useState('');

  const [upcoming, setUpcoming] = useState<Todo[]>([]);
  const [upcomingLoading, setUpcomingLoading] = useState(false);

  const [selectedTodo, setSelectedTodo] = useState<Todo | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [stats, setStats] = useState({ total: 0, active: 0, completed: 0 });

  useEffect(() => {
    if (!token && !isLoading) {
      router.push('/login');
      return;
    }
    if (token) {
      loadStats();
      loadUpcoming();
      setCategories(getCategories());
    }
  }, [token, isLoading, router]);

  async function loadStats() {
    try {
      const res = await todoApi.getAll(1, 1000);
      const items = res.data || [];
      setStats({
        total: res.meta.total,
        active: items.filter((t) => !t.isDone).length,
        completed: items.filter((t) => t.isDone).length,
      });
    } catch (err) {
      console.error(err);
    }
  }

  async function loadUpcoming() {
    setUpcomingLoading(true);
    try {
      const res = await todoApi.getAll(1, 100);
      const items: Todo[] = res.data || [];
      const sortedWithDue = items
        .filter((t) => t.dueDate && !t.isDone)
        .sort((a, b) => new Date(a.dueDate as string).getTime() - new Date(b.dueDate as string).getTime())
        .slice(0, 3);
      setUpcoming(sortedWithDue);
    } catch (err) {
      console.error(err);
    } finally {
      setUpcomingLoading(false);
    }
  }

  async function handleCreate(data: { 
    title: string; 
    description?: string; 
    priority?: any; 
    dueDate?: string; 
    category?: string;
    files?: File[];
  }) {
    try {
      await todoApi.create(data);
      loadStats();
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

  async function handleDeleteAttachment(todoId: number, fileUrl: string) {
    if (!confirm('Delete this file?')) return;
    try {
      await todoApi.deleteAttachment(todoId, fileUrl);
      const updated = await todoApi.getOne(todoId);
      setSelectedTodo(updated);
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

  return (
    <div className="min-h-full bg-gray-100">
      <Navbar />

      <header className="relative bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Stats Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 mb-8">
            <div className="rounded-lg bg-white px-4 py-6 shadow">
              <div className="flex items-center">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">Total</p>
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

          {/* Create Todo Section */}
          <div className="rounded-lg bg-white shadow mb-8">
            <div className="px-4 py-6 sm:px-6 flex items-center justify-between border-b">
              <h2 className="text-lg font-medium text-gray-900">Create New Todo</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => setShowAddCat(true)} className="px-3 py-2 bg-gray-100 rounded hover:bg-gray-200 transition text-sm font-medium">
                  Add Category
                </button>
                <span className="text-sm text-gray-500">{categories.length} categories</span>
              </div>
            </div>

            <div className="px-4 pb-6 sm:px-6 pt-6">
              <TodoForm onSubmit={handleCreate} categories={categories} />
            </div>
          </div>

          {/* Upcoming Tasks Section */}
          <div className="rounded-lg bg-white shadow mb-8">
            <div className="px-4 py-6 sm:px-6 border-b">
              <h2 className="text-lg font-medium text-gray-900">Upcoming Tasks</h2>
              <p className="text-sm text-gray-600 mt-1">3 nearest tasks by due date</p>
            </div>

            {upcomingLoading ? (
              <div className="px-4 py-12 text-center">
                <svg className="mx-auto h-12 w-12 animate-spin text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <p className="mt-4 text-gray-500">Loading upcoming tasks...</p>
              </div>
            ) : upcoming.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="mt-4 text-gray-500">No upcoming tasks</p>
              </div>
            ) : (
              <div className="divide-y">
                {upcoming.map((todo) => (
                  <div key={todo.id} className="px-4 py-4 sm:px-6 hover:bg-gray-50 transition">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">{todo.title}</h3>
                        {todo.description && <p className="text-sm text-gray-600 mt-1">{todo.description}</p>}
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          <span className={`inline-block px-2 py-1 text-xs font-semibold rounded ${
                            todo.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                            todo.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {todo.priority}
                          </span>
                          {todo.category && (
                            <span className="inline-block px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                              {todo.category}
                            </span>
                          )}
                          {todo.dueDate && (
                            <span className="text-xs text-gray-600">
                              Due: {new Date(todo.dueDate).toLocaleDateString('id-ID')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="px-4 py-4 sm:px-6 border-t bg-gray-50">
              <button
                onClick={() => router.push('/tasks')}
                className="w-full px-4 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition"
              >
                View All Tasks
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Add Category Modal */}
      {showAddCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white rounded shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Add Category</h3>
              <button onClick={() => setShowAddCat(false)} className="text-gray-500 hover:text-gray-700">
                ✕
              </button>
            </div>

            <input 
              value={newCategory} 
              onChange={(e) => setNewCategory(e.target.value)} 
              placeholder="Category name" 
              className="w-full rounded-md border px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
            />
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setShowAddCat(false)} className="px-4 py-2 bg-gray-100 rounded hover:bg-gray-200 transition">
                Cancel
              </button>
              <button onClick={handleAddCategory} className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition">
                Add
              </button>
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