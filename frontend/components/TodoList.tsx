'use client';
import { Todo } from '../lib/api';

export default function TodoList({
  todos,
  onToggle,
  onDelete,
}: {
  todos: Todo[];
  onToggle: (id: number, isDone: boolean) => void;
  onDelete: (id: number) => void;
}) {
  if (todos.length === 0) {
    return <div className="text-center text-slate-500">Belum ada todo</div>;
  }
  return (
    <ul className="space-y-3">
      {todos.map((t) => (
        <li key={t.id} className="bg-white p-4 rounded shadow flex items-start justify-between">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={t.isDone}
              onChange={() => onToggle(t.id, t.isDone)}
              className="mt-1"
            />
            <div>
              <div className={`font-medium ${t.isDone ? 'line-through text-slate-400' : ''}`}>{t.title}</div>
              {t.description && <div className="text-sm text-slate-600">{t.description}</div>}
              <div className="text-xs text-slate-400 mt-1">{new Date(t.createdAt).toLocaleString()}</div>
            </div>
          </div>

          <div>
            <button
              className="text-sm bg-red-500 text-white px-3 py-1 rounded"
              onClick={() => onDelete(t.id)}
            >
              Hapus
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}