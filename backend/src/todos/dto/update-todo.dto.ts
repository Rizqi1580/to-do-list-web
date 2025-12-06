export class UpdateTodoDto {
  title?: string;

  description?: string;

  isDone?: boolean;

  priority?: 'LOW' | 'MEDIUM' | 'HIGH';

  dueDate?: string;

  category?: string;
}
