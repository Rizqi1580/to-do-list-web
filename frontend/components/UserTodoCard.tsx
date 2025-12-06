'use client';
import { Todo, Priority } from "../lib/api";

function priorityColor(p: Priority | string) {
  if (p === Priority.HIGH) return "bg-red-600";
  if (p === Priority.MEDIUM) return "bg-yellow-500 text-black";
  return "bg-gray-500";
}

export default function UserTodoCard({ todo }: { todo: Todo }) {
  return (
    <div className="rounded-lg bg-gray-800 text-white shadow p-4 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold">{todo.title}</h3>
            <p className="text-sm text-gray-300 mt-1 line-clamp-2">
              {todo.description ?? ""}
            </p>
          </div>

          <div className="ml-3 flex flex-col items-end">
            <span
              className={`inline-flex items-center px-2 py-0.5 text-xs font-medium rounded ${priorityColor(
                todo.priority
              )}`}
            >
              {todo.priority}
            </span>
            <div className="mt-2 text-xs text-gray-400">
              {todo.isDone ? "Done" : "Open"}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between text-sm text-gray-300">
          <div>
            {todo.category && (
              <span className="inline-block bg-white/6 px-2 py-0.5 rounded">
                {todo.category}
              </span>
            )}
          </div>

          <div>
            {todo.dueDate ? (
              <span>Due: {new Date(todo.dueDate).toLocaleDateString()}</span>
            ) : (
              <span className="text-gray-500">No due</span>
            )}
          </div>
        </div>
      </div>

      {/* Read-only mode → Tidak ada tombol */}
      <div className="mt-4 text-xs text-gray-400 text-right">
        Read-only view
      </div>
    </div>
  );
}
