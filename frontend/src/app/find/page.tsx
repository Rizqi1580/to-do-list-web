'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../context/AuthContext';
import { userApi, Priority } from '../../../lib/api';
import Navbar from '../../../components/Navbar';
import UserTodoCard from '../../../components/UserTodoCard';

interface UserResult {
  id: number;
  name: string;
  avatar: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

interface Todo {
  id: number;
  title: string;
  description: string | null;
  priority: Priority;
  dueDate: string | null;
  category: string | null;
  isDone: boolean;
  createdAt: string;
}

export default function FindPage() {
  const router = useRouter();
  const { token, isLoading } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserResult | null>(null);
  const [userTodos, setUserTodos] = useState<Todo[]>([]);
  const [loadingTodos, setLoadingTodos] = useState(false);

  useEffect(() => {
    if (!token && !isLoading) {
      router.push('/login');
      return;
    }
  }, [token, isLoading, router]);

  async function handleSearch() {
    if (!query.trim()) {
      setResults([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const response = await userApi.search(query);
      setResults(response.data || []);
    } catch (err) {
      console.error('Search failed:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectUser(user: UserResult) {
    setSelectedUser(user);
    setLoadingTodos(true);
    try {
      const todos = await userApi.getUserTodos(user.id);
      setUserTodos(todos || []);
    } catch (err) {
      console.error('Failed to load user todos:', err);
      setUserTodos([]);
    } finally {
      setLoadingTodos(false);
    }
  }

  function handleKeyPress(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      handleSearch();
    }
  }

  return (
    <div className="min-h-full bg-gray-100">
      <Navbar />

      <header className="relative bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Find Users</h1>
        </div>
      </header>

      <main>
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {/* Search Card */}
          <div className="rounded-lg bg-white shadow mb-8">
            <div className="px-4 py-6 sm:px-6">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Search by username..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="flex-1 rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
                />
                <button
                  onClick={handleSearch}
                  disabled={loading}
                  className="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Users List */}
            <div className="lg:col-span-1">
              {!searched ? (
                <div className="rounded-lg bg-white shadow">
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
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                    <p className="mt-4 text-gray-500">Enter a username to search</p>
                  </div>
                </div>
              ) : loading ? (
                <div className="rounded-lg bg-white shadow">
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
                    <p className="mt-4 text-gray-500">Searching...</p>
                  </div>
                </div>
              ) : results.length === 0 ? (
                <div className="rounded-lg bg-white shadow">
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
                        d="M12 8c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-4.5c0-2.33-4.67-3.5-7-3.5z"
                      />
                    </svg>
                    <p className="mt-4 text-gray-500">No users found matching "{query}"</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  {results.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => handleSelectUser(user)}
                      className={`w-full text-left rounded-lg p-4 transition ${
                        selectedUser?.id === user.id
                          ? 'bg-indigo-600 text-white shadow-lg'
                          : 'bg-white text-gray-900 shadow hover:shadow-lg hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.name}
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div
                            className={`h-10 w-10 rounded-full flex items-center justify-center ${
                              selectedUser?.id === user.id
                                ? 'bg-white/20'
                                : 'bg-gradient-to-br from-indigo-400 to-purple-500'
                            }`}
                          >
                            <span
                              className={`text-sm font-bold ${
                                selectedUser?.id === user.id ? 'text-white' : 'text-white'
                              }`}
                            >
                              {user.name?.charAt(0).toUpperCase() || '?'}
                            </span>
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold truncate">{user.name || 'Unknown User'}</h3>
                          <p
                            className={`text-xs ${
                              selectedUser?.id === user.id ? 'text-white/70' : 'text-gray-500'
                            }`}
                          >
                            Joined {new Date(user.createdAt).toLocaleDateString('id-ID')}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* User Todos */}
            <div className="lg:col-span-2">
              {!selectedUser ? (
                <div className="rounded-lg bg-white shadow">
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
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                      />
                    </svg>
                    <p className="mt-4 text-gray-500">Select a user to view their public tasks</p>
                  </div>
                </div>
              ) : loadingTodos ? (
                <div className="rounded-lg bg-white shadow">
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
                    <p className="mt-4 text-gray-500">Loading tasks...</p>
                  </div>
                </div>
              ) : userTodos.length === 0 ? (
                <div className="rounded-lg bg-white shadow">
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
                    <p className="mt-4 text-gray-500">{selectedUser.name} has no public tasks yet</p>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {selectedUser.name}'s Tasks ({userTodos.length})
                    </h2>
                    <p className="text-sm text-gray-600 mt-1">Public, read-only access</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {userTodos.map((todo) => (
                      <UserTodoCard key={todo.id} todo={todo} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}