'use client';
import { Todo, Priority } from '../lib/api';

const priorityColors = {
  [Priority.LOW]: 'bg-green-100 text-green-800',
  [Priority.MEDIUM]: 'bg-yellow-100 text-yellow-800',
  [Priority.HIGH]: 'bg-red-100 text-red-800',
};

const priorityLabels = {
  [Priority.LOW]: 'Low',
  [Priority.MEDIUM]: 'Medium',
  [Priority.HIGH]: 'High',
};

interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number, isDone: boolean) => void;
  onDelete: (id: number) => void;
  onSelect?: (id: number) => void;
  readOnly?: boolean;
}

export default function TodoList({
  todos,
  onToggle,
  onDelete,
  onSelect,
  readOnly = false,
}: TodoListProps) {
  if (todos.length === 0) {
    return (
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
        <p className="mt-4 text-gray-500">No tasks found</p>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-gray-200">
      {todos.map((todo) => (
        <li key={todo.id} className="px-4 py-4 sm:px-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start gap-3 flex-1">

              {/* Checkbox — disembunyikan jika readOnly */}
              {!readOnly && (
                <input
                  type="checkbox"
                  checked={todo.isDone}
                  onChange={() => onToggle(todo.id, todo.isDone)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600 cursor-pointer"
                />
              )}

              {/* Content */}
              <div className="flex-1">
                <div
                  className={`font-medium text-gray-900 ${
                    todo.isDone ? 'line-through text-gray-500' : ''
                  }`}
                >
                  <button
                    onClick={() => onSelect?.(todo.id)}
                    className="text-left hover:text-indigo-600 transition"
                  >
                    {todo.title}
                  </button>
                </div>

                {todo.description && (
                  <p className="mt-1 text-sm text-gray-600">{todo.description}</p>
                )}

                {/* Metadata */}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                  <span
                    className={`inline-block px-2 py-1 rounded ${priorityColors[todo.priority]}`}
                  >
                    {priorityLabels[todo.priority]}
                  </span>

                  {todo.category && (
                    <span className="inline-block px-2 py-1 rounded bg-blue-100 text-blue-800">
                      {todo.category}
                    </span>
                  )}

                  {todo.dueDate && (
                    <span>
                      Due: {new Date(todo.dueDate).toLocaleDateString()}{' '}
                      {new Date(todo.dueDate).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  )}

                  <span>Created: {new Date(todo.createdAt).toLocaleDateString()}</span>

                  {/* Attachments Indicator */}
                  {todo.attachments && todo.attachments.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-purple-100 text-purple-800">
                      <svg 
                        className="w-3.5 h-3.5" 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" 
                        />
                      </svg>
                      {todo.attachments.length}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Delete button — disembunyikan jika readOnly */}
            {!readOnly && (
              <button
                onClick={() => onDelete(todo.id)}
                className="ml-4 text-red-600 hover:text-red-900 text-sm font-medium"
              >
                Delete
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}