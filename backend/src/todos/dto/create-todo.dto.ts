export class CreateTodoDto {
  title: string;

  description?: string;

  priority?: 'LOW' | 'MEDIUM' | 'HIGH';

  dueDate?: string;

  category?: string;
}
