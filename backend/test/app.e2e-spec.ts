import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Task Management API (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  // Test data
  let testUser: any;
  let testUser2: any;
  let testToken: string;
  let testToken2: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);

    // Clean database
    await prisma.todo.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    // Clean up database
    await prisma.todo.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });

  describe('Authentication (Auth Module)', () => {
    describe('POST /auth/register', () => {
      it('should register a new user successfully', async () => {
        const res = await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            email: 'user1@test.com',
            password: 'password123',
          })
          .expect(201);

        expect(res.body).toHaveProperty('access_token');
        expect(res.body).toHaveProperty('user');
        expect(res.body.user.email).toBe('user1@test.com');

        testUser = res.body.user;
        testToken = res.body.access_token;
      });

      it('should fail to register with duplicate email', async () => {
        await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            email: 'user1@test.com',
            password: 'password123',
          })
          .expect(400);
      });

      it('should fail to register with invalid email', async () => {
        await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            email: 'invalid-email',
            password: 'password123',
          })
          .expect(400);
      });

      it('should fail to register with missing password', async () => {
        await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            email: 'user2@test.com',
          })
          .expect(400);
      });
    });

    describe('POST /auth/login', () => {
      it('should login user with correct credentials', async () => {
        const res = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: 'user1@test.com',
            password: 'password123',
          })
          .expect(200);

        expect(res.body).toHaveProperty('access_token');
        expect(res.body.user.email).toBe('user1@test.com');
      });

      it('should fail login with wrong password', async () => {
        await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: 'user1@test.com',
            password: 'wrongpassword',
          })
          .expect(401);
      });

      it('should fail login with non-existent email', async () => {
        await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: 'nonexistent@test.com',
            password: 'password123',
          })
          .expect(401);
      });
    });
  });

  describe('Users (Users Module)', () => {
    beforeAll(async () => {
      // Create second test user
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user2@test.com',
          password: 'password123',
        });

      testUser2 = res.body.user;
      testToken2 = res.body.access_token;
    });

    describe('GET /users/me', () => {
      it('should return current user profile with valid token', async () => {
        const res = await request(app.getHttpServer())
          .get('/users/me')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(res.body).toHaveProperty('id');
        expect(res.body.email).toBe('user1@test.com');
        expect(res.body).toHaveProperty('avatarUrl');
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer()).get('/users/me').expect(401);
      });

      it('should fail with invalid token', async () => {
        await request(app.getHttpServer())
          .get('/users/me')
          .set('Authorization', 'Bearer invalid-token')
          .expect(401);
      });
    });

    describe('PATCH /users/me', () => {
      it('should update user name successfully', async () => {
        const res = await request(app.getHttpServer())
          .patch('/users/me')
          .set('Authorization', `Bearer ${testToken}`)
          .send({ name: 'Test User One' })
          .expect(200);

        expect(res.body.name).toBe('Test User One');
      });

      it('should fail to update without authentication', async () => {
        await request(app.getHttpServer())
          .patch('/users/me')
          .send({ name: 'New Name' })
          .expect(401);
      });
    });

    describe('GET /users/search', () => {
      it('should search users by name', async () => {
        const res = await request(app.getHttpServer())
          .get('/users/search?q=Test%20User')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(Array.isArray(res.body)).toBe(true);
        expect(res.body.length).toBeGreaterThan(0);
        expect(res.body[0]).toHaveProperty('name');
        expect(res.body[0]).toHaveProperty('id');
      });

      it('should return empty array for no matches', async () => {
        const res = await request(app.getHttpServer())
          .get('/users/search?q=nonexistent')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(Array.isArray(res.body)).toBe(true);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get('/users/search?q=test')
          .expect(401);
      });
    });

    describe('GET /users/:id/todos', () => {
      it('should get user todos', async () => {
        const res = await request(app.getHttpServer())
          .get(`/users/${testUser.id}/todos`)
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(Array.isArray(res.body)).toBe(true);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get(`/users/${testUser.id}/todos`)
          .expect(401);
      });
    });

    describe('PATCH /users/me/password', () => {
      it('should change password successfully', async () => {
        await request(app.getHttpServer())
          .patch('/users/me/password')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            oldPassword: 'password123',
            newPassword: 'newpassword456',
          })
          .expect(200);

        // Verify login with new password
        const res = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: 'user1@test.com',
            password: 'newpassword456',
          })
          .expect(200);

        expect(res.body).toHaveProperty('access_token');

        // Update testToken for subsequent tests
        testToken = res.body.access_token;
      });

      it('should fail with wrong old password', async () => {
        await request(app.getHttpServer())
          .patch('/users/me/password')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            oldPassword: 'wrongpassword',
            newPassword: 'anotherpassword',
          })
          .expect(400);
      });
    });
  });

  describe('Todos (Todos Module)', () => {
    let createdTodoId: number;
    let createdTodoId2: number;

    describe('POST /todos', () => {
      it('should create a new todo successfully', async () => {
        const res = await request(app.getHttpServer())
          .post('/todos')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            title: 'Test Todo',
            description: 'This is a test todo',
            priority: 'HIGH',
            dueDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
            category: 'Work',
          })
          .expect(201);

        expect(res.body).toHaveProperty('id');
        expect(res.body.title).toBe('Test Todo');
        expect(res.body.priority).toBe('HIGH');
        expect(res.body.category).toBe('Work');
        expect(res.body.isDone).toBe(false);

        createdTodoId = res.body.id;
      });

      it('should create todo with minimal fields', async () => {
        const res = await request(app.getHttpServer())
          .post('/todos')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            title: 'Minimal Todo',
          })
          .expect(201);

        expect(res.body.title).toBe('Minimal Todo');
        expect(res.body.priority).toBe('LOW'); // Default priority
        expect(res.body.isDone).toBe(false);

        createdTodoId2 = res.body.id;
      });

      it('should fail without title', async () => {
        await request(app.getHttpServer())
          .post('/todos')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            description: 'No title',
          })
          .expect(400);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .post('/todos')
          .send({
            title: 'Unauthorized Todo',
          })
          .expect(401);
      });

      it('should fail with invalid priority', async () => {
        await request(app.getHttpServer())
          .post('/todos')
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            title: 'Invalid Priority',
            priority: 'INVALID',
          })
          .expect(400);
      });
    });

    describe('GET /todos', () => {
      it('should get all user todos with pagination', async () => {
        const res = await request(app.getHttpServer())
          .get('/todos?page=1&limit=10')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(res.body).toHaveProperty('data');
        expect(res.body).toHaveProperty('meta');
        expect(res.body.meta).toHaveProperty('total');
        expect(res.body.meta).toHaveProperty('page');
        expect(res.body.meta).toHaveProperty('limit');
        expect(Array.isArray(res.body.data)).toBe(true);
      });

      it('should filter todos by priority', async () => {
        const res = await request(app.getHttpServer())
          .get('/todos?page=1&limit=10&priority=HIGH')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(res.body).toHaveProperty('data');
        res.body.data.forEach((todo: any) => {
          expect(todo.priority).toBe('HIGH');
        });
      });

      it('should filter todos by category', async () => {
        const res = await request(app.getHttpServer())
          .get('/todos?page=1&limit=10&category=Work')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(res.body).toHaveProperty('data');
        res.body.data.forEach((todo: any) => {
          if (todo.category) {
            expect(todo.category).toBe('Work');
          }
        });
      });

      it('should filter todos by status', async () => {
        const res = await request(app.getHttpServer())
          .get('/todos?page=1&limit=10&status=active')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(res.body).toHaveProperty('data');
        res.body.data.forEach((todo: any) => {
          expect(todo.isDone).toBe(false);
        });
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer()).get('/todos').expect(401);
      });
    });

    describe('GET /todos/:id', () => {
      it('should get a specific todo by id', async () => {
        const res = await request(app.getHttpServer())
          .get(`/todos/${createdTodoId}`)
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        expect(res.body.id).toBe(createdTodoId);
        expect(res.body.title).toBe('Test Todo');
      });

      it('should fail with non-existent todo id', async () => {
        await request(app.getHttpServer())
          .get('/todos/99999')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(404);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .get(`/todos/${createdTodoId}`)
          .expect(401);
      });
    });

    describe('PUT /todos/:id', () => {
      it('should update a todo successfully', async () => {
        const res = await request(app.getHttpServer())
          .put(`/todos/${createdTodoId}`)
          .set('Authorization', `Bearer ${testToken}`)
          .send({
            title: 'Updated Todo',
            priority: 'MEDIUM',
            isDone: true,
          })
          .expect(200);

        expect(res.body.title).toBe('Updated Todo');
        expect(res.body.priority).toBe('MEDIUM');
        expect(res.body.isDone).toBe(true);
      });

      it('should fail to update non-existent todo', async () => {
        await request(app.getHttpServer())
          .put('/todos/99999')
          .set('Authorization', `Bearer ${testToken}`)
          .send({ title: 'New Title' })
          .expect(404);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .put(`/todos/${createdTodoId}`)
          .send({ title: 'Unauthorized Update' })
          .expect(401);
      });

      it('should prevent other users from updating', async () => {
        await request(app.getHttpServer())
          .put(`/todos/${createdTodoId}`)
          .set('Authorization', `Bearer ${testToken2}`)
          .send({ title: 'Hacked' })
          .expect(403);
      });
    });

    describe('DELETE /todos/:id', () => {
      it('should delete a todo successfully', async () => {
        await request(app.getHttpServer())
          .delete(`/todos/${createdTodoId2}`)
          .set('Authorization', `Bearer ${testToken}`)
          .expect(200);

        // Verify deletion
        await request(app.getHttpServer())
          .get(`/todos/${createdTodoId2}`)
          .set('Authorization', `Bearer ${testToken}`)
          .expect(404);
      });

      it('should fail to delete non-existent todo', async () => {
        await request(app.getHttpServer())
          .delete('/todos/99999')
          .set('Authorization', `Bearer ${testToken}`)
          .expect(404);
      });

      it('should fail without authentication', async () => {
        await request(app.getHttpServer())
          .delete(`/todos/${createdTodoId}`)
          .expect(401);
      });

      it('should prevent other users from deleting', async () => {
        await request(app.getHttpServer())
          .delete(`/todos/${createdTodoId}`)
          .set('Authorization', `Bearer ${testToken2}`)
          .expect(403);
      });
    });
  });

  describe('Complete User Flows (Integration)', () => {
    describe('Register → Login → Create Todo → Update → Retrieve', () => {
      let flowToken: string;
      let flowUser: any;
      let flowTodoId: number;

      it('should register new user', async () => {
        const res = await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            email: 'flow@test.com',
            password: 'flowpassword123',
          })
          .expect(201);

        expect(res.body).toHaveProperty('access_token');
        flowToken = res.body.access_token;
        flowUser = res.body.user;
      });

      it('should login and get token', async () => {
        const res = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email: 'flow@test.com',
            password: 'flowpassword123',
          })
          .expect(200);

        expect(res.body.access_token).toBeTruthy();
        flowToken = res.body.access_token;
      });

      it('should update user profile', async () => {
        const res = await request(app.getHttpServer())
          .patch('/users/me')
          .set('Authorization', `Bearer ${flowToken}`)
          .send({ name: 'Flow Test User' })
          .expect(200);

        expect(res.body.name).toBe('Flow Test User');
      });

      it('should create a todo', async () => {
        const res = await request(app.getHttpServer())
          .post('/todos')
          .set('Authorization', `Bearer ${flowToken}`)
          .send({
            title: 'Flow Todo',
            description: 'Testing complete flow',
            priority: 'HIGH',
            category: 'Test',
          })
          .expect(201);

        flowTodoId = res.body.id;
        expect(res.body.title).toBe('Flow Todo');
      });

      it('should retrieve created todo', async () => {
        const res = await request(app.getHttpServer())
          .get(`/todos/${flowTodoId}`)
          .set('Authorization', `Bearer ${flowToken}`)
          .expect(200);

        expect(res.body.id).toBe(flowTodoId);
        expect(res.body.title).toBe('Flow Todo');
        expect(res.body.userId).toBe(flowUser.id);
      });

      it('should update the todo', async () => {
        const res = await request(app.getHttpServer())
          .put(`/todos/${flowTodoId}`)
          .set('Authorization', `Bearer ${flowToken}`)
          .send({
            title: 'Updated Flow Todo',
            isDone: true,
          })
          .expect(200);

        expect(res.body.title).toBe('Updated Flow Todo');
        expect(res.body.isDone).toBe(true);
      });

      it('should list todos with pagination', async () => {
        const res = await request(app.getHttpServer())
          .get('/todos?page=1&limit=5')
          .set('Authorization', `Bearer ${flowToken}`)
          .expect(200);

        expect(res.body.data.length).toBeGreaterThan(0);
        const found = res.body.data.find((t: any) => t.id === flowTodoId);
        expect(found).toBeTruthy();
      });

      it('should delete the todo', async () => {
        await request(app.getHttpServer())
          .delete(`/todos/${flowTodoId}`)
          .set('Authorization', `Bearer ${flowToken}`)
          .expect(200);

        // Verify deletion
        await request(app.getHttpServer())
          .get(`/todos/${flowTodoId}`)
          .set('Authorization', `Bearer ${flowToken}`)
          .expect(404);
      });
    });
  });

  describe('Error Handling & Validation', () => {
    it('should handle malformed JSON', async () => {
      const res = await request(app.getHttpServer())
        .post('/todos')
        .set('Authorization', `Bearer ${testToken}`)
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(res.body).toHaveProperty('message');
    });

    it('should enforce required fields validation', async () => {
      await request(app.getHttpServer())
        .post('/todos')
        .set('Authorization', `Bearer ${testToken}`)
        .send({}) // Empty body
        .expect(400);
    });

    it('should handle database constraints', async () => {
      // Try to register with duplicate email
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          email: 'user1@test.com',
          password: 'password123',
        })
        .expect(400);
    });
  });
});
