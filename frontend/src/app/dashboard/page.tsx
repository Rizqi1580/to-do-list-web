'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { todoApi, Todo } from '../../../lib/api';
import TodoForm from '../../../components/TodoForm';
import TodoList from '../../../components/TodoList';

export default function DashboardPage() {
  const router = useRouter();
  const { user, logout, token } = useAuth();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  useEffect(() => {
    if (!token) {
      router.push('/login');
      return;
    }
    loadTodos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function loadTodos() {
    setLoading(true);
    try {
      const res = await todoApi.getAll();
      setTodos(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(data: { title: string; description?: string }) {
    try {
      await todoApi.create(data);
      await loadTodos();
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
      setTodos((t) => t.filter((x) => x.id !== id));
    } catch (err) {
      console.error(err);
    }
  }

  const filtered = todos.filter((t) =>
    filter === 'all' ? true : filter === 'active' ? !t.isDone : t.isDone
  );

  return (
    <div className="min-h-screen p-6">
      <header className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Dashboard</h2>
        <div className="flex items-center gap-4">
          <div className="text-sm text-slate-600">{user?.email}</div>
          <button
            className="text-sm bg-red-500 text-white px-3 py-1 rounded"
            onClick={() => {
              logout();
              router.push('/login');
            }}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto">
        <div className="mb-6">
          <TodoForm onSubmit={handleCreate} />
        </div>

        <div className="flex gap-2 mb-4">
          <button
            className={`px-3 py-1 rounded ${filter === 'all' ? 'bg-indigo-600 text-white' : 'bg-white border'}`}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={`px-3 py-1 rounded ${filter === 'active' ? 'bg-indigo-600 text-white' : 'bg-white border'}`}
            onClick={() => setFilter('active')}
          >
            Active
          </button>
          <button
            className={`px-3 py-1 rounded ${filter === 'completed' ? 'bg-indigo-600 text-white' : 'bg-white border'}`}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
        </div>

        {loading ? (
          <div>Loading...</div>
        ) : (
          <TodoList todos={filtered} onToggle={handleToggle} onDelete={handleDelete} />
        )}
      </main>
    </div>
  );
}