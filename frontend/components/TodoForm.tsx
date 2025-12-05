'use client';
import { useState } from 'react';

export default function TodoForm({ onSubmit }: { onSubmit: (data: { title: string; description?: string }) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setLoading(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim() || undefined });
      setTitle('');
      setDescription('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow">
      <div className="mb-2">
        <input
          className="w-full border rounded px-3 py-2"
          placeholder="Judul todo"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="mb-2">
        <textarea
          className="w-full border rounded px-3 py-2"
          placeholder="Deskripsi (opsional)"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div>
        <button className="bg-indigo-600 text-white px-4 py-2 rounded" disabled={loading}>
          {loading ? 'Menambahkan...' : 'Tambah'}
        </button>
      </div>
    </form>
  );
}