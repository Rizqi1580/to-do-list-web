'use client';

import { useEffect, useState } from 'react';
import Navbar from '../../../components/Navbar';
import UserTodoCard from '../../../components/UserTodoCard';
import { useAuth } from '../../../context/AuthContext';
import { Todo } from '../../../lib/api';

export default function FindPage() {
  const { token } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingTodos, setLoadingTodos] = useState(false);

  async function fetchUsers() {
    setLoadingUsers(true);
    try {
      const res = await fetch('http://localhost:3001/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setUsers(data);
    } finally {
      setLoadingUsers(false);
    }
  }

  async function fetchUserTodos(id: number) {
    setLoadingTodos(true);
    try {
      const res = await fetch(`http://localhost:3001/users/${id}/todos`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setTodos(data);
    } finally {
      setLoadingTodos(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  function handleSelectUser(id: number) {
    setSelectedUserId(id);
    fetchUserTodos(id);
  }

  return (
    <div className="min-h-full bg-gray-100">
      <Navbar />

      {/* HEADER */}
      <header className="relative bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Find Other Users' Tasks
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main>
        <div className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8">

          {/* ======= USERS LIST ======= */}
          <div className="bg-white border rounded-lg shadow p-4 mb-8">
            <h2 className="text-lg font-semibold mb-4 text-gray-800">Browse Users</h2>

            {loadingUsers ? (
              <p className="text-gray-500">Loading users...</p>
            ) : (
              <ul className="divide-y divide-gray-200">
                {users.map((u) => (
                  <li key={u.id} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100 flex items-center justify-center flex-shrink-0">
                        {u.avatarUrl ? (
                          <img
                            src={u.avatarUrl}
                            alt={u.name || 'User'}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                              e.currentTarget.parentElement!.innerHTML = '<span class="text-2xl text-gray-400">👤</span>';
                            }}
                          />
                        ) : (
                          <span className="text-2xl text-gray-400">👤</span>
                        )}
                      </div>

                      {/* User Info */}
                      <div>
                        <p className="font-medium text-gray-900">{u.name || 'Unnamed User'}</p>
                        <p className="text-sm text-gray-500">{u.email}</p>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSelectUser(u.id)}
                      className="rounded-md bg-indigo-600 px-3 py-1 text-sm text-white hover:bg-indigo-500"
                    >
                      View Tasks
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* ======= TASKS OF SELECTED USER ======= */}
          {selectedUserId && (
            <div className="bg-white border rounded-lg shadow p-4">
              <h2 className="text-lg font-semibold mb-4 text-gray-800">
                Tasks from User #{selectedUserId}
              </h2>

              {loadingTodos ? (
                <p className="text-gray-500">Loading tasks...</p>
              ) : todos.length === 0 ? (
                <p className="text-gray-500">No tasks found</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {todos.map((t) => (
                    <UserTodoCard key={t.id} todo={t} />
                  ))}
                </div>
              )}

              <p className="text-xs text-gray-500 mt-3">
                * You cannot modify or delete tasks from other users.
              </p>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}