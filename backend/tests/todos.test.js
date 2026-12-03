/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase } from "./helpers.js";

const userA = {
  fName: "Jane",
  lName: "Doe",
  email: "jane@example.com",
  username: "jdoe",
  password: "password123",
};

const userB = {
  fName: "Alex",
  lName: "Kim",
  email: "alex@example.com",
  username: "akim",
  password: "password123",
};

async function register(payload) {
  const response = await request(app).post("/todo/register").send(payload);
  expect(response.status).toBe(201);
  return response.body;
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

async function createList(token, name) {
  const response = await request(app).post("/todo/lists").set(auth(token)).send({ name });
  expect(response.status).toBe(201);
  return response.body;
}

function createTodo(token, listId, title, extra = {}) {
  return request(app)
    .post(`/todo/lists/${listId}/todos`)
    .set(auth(token))
    .send({ title, ...extra });
}

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const response = await createTodo(user.token, list.id, "Buy milk");

      expect(response.status).toBe(201);
      expect(response.body.completed).toBe(false);
      expect(response.body.userId).toBe(user.userId);
      expect(response.body.listId).toBe(list.id);
      expect(response.body.title).toBe("Buy milk");

      const listed = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token));
      expect(listed.status).toBe(200);
      expect(listed.body.map((todo) => todo.title)).toContain("Buy milk");
    });

    it("User adds a todo with an empty title", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");

      const empty = await createTodo(user.token, list.id, "   ");
      expect(empty.status).toBe(400);
      expect(empty.body).toEqual({ message: "Todo title is required." });

      const missing = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token))
        .send({});
      expect(missing.status).toBe(400);
      expect(missing.body).toEqual({ message: "Todo title is required." });

      const tooLong = await createTodo(user.token, list.id, "a".repeat(256));
      expect(tooLong.status).toBe(400);
      expect(tooLong.body).toEqual({
        message: "Todo title must be 255 characters or fewer.",
      });

      const stored = await db.todo.findAll();
      expect(stored).toHaveLength(0);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const mine = await createList(user.token, "Work");
      const theirs = await createList(other.token, "Work");
      await createTodo(user.token, mine.id, "My task");
      await createTodo(other.token, theirs.id, "Their task");

      const response = await request(app)
        .get(`/todo/lists/${mine.id}/todos`)
        .set(auth(user.token));

      expect(response.status).toBe(200);
      expect(response.body.map((todo) => todo.title)).toEqual(["My task"]);
      expect(response.body.every((todo) => todo.userId === user.userId)).toBe(true);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk");

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ completed: true });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
      expect(response.body.title).toBe("Buy milk");

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.completed).toBe(true);

      await createTodo(user.token, list.id, "Buy eggs");
      const listed = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token));
      expect(listed.body.map((todo) => todo.title)).toEqual(["Buy eggs", "Buy milk"]);
    });

    it("User marks a completed todo as incomplete", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk");
      await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ completed: true });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ completed: false });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(false);

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk");

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ title: "Buy oat milk" });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe("Buy oat milk");
      expect(response.body.id).toBe(created.body.id);

      const listed = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token));
      expect(listed.body.map((todo) => todo.title)).toEqual(["Buy oat milk"]);
    });

    it("User deletes a todo", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk");

      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(auth(user.token));

      expect([200, 204]).toContain(response.status);

      const listed = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token));
      expect(listed.body).toEqual([]);

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const secret = await createList(other.token, "Secret");
      await createTodo(other.token, secret.id, "Hidden task");

      const response = await request(app)
        .get(`/todo/lists/${secret.id}/todos`)
        .set(auth(user.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `List with id=${secret.id} not found.`,
      });
      expect(JSON.stringify(response.body)).not.toContain("Hidden task");
    });

    it("User attempts to add a todo to another user's list", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const secret = await createList(other.token, "Secret");

      const response = await createTodo(user.token, secret.id, "Intruder task");

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `List with id=${secret.id} not found.`,
      });

      const stored = await db.todo.findAll({ where: { listId: secret.id } });
      expect(stored).toHaveLength(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const secret = await createList(other.token, "Secret");
      const created = await createTodo(other.token, secret.id, "Hidden task");

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ title: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `Todo with id=${created.body.id} not found.`,
      });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.title).toBe("Hidden task");
    });

    it("User attempts to delete another user's todo", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const secret = await createList(other.token, "Secret");
      const created = await createTodo(other.token, secret.id, "Hidden task");

      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set(auth(user.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `Todo with id=${created.body.id} not found.`,
      });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored).not.toBeNull();
      expect(stored.title).toBe("Hidden task");
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const response = await createTodo(user.token, list.id, "Buy milk", { userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(user.userId);
      expect(response.body.userId).not.toBe(999);
      expect(response.body.listId).toBe(list.id);

      const stored = await db.todo.findByPk(response.body.id);
      expect(stored.userId).toBe(user.userId);
    });

    it("Unauthenticated API request for todos", async () => {
      const response = await request(app).get("/todo/lists/1/todos");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      await createTodo(user.token, list.id, "Buy milk");
      await createTodo(user.token, list.id, "Buy eggs");

      const response = await request(app).delete(`/todo/lists/${list.id}`).set(auth(user.token));

      expect([200, 204]).toContain(response.status);

      const stored = await db.todo.findAll({ where: { listId: list.id } });
      expect(stored).toHaveLength(0);

      const again = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token));
      expect(again.status).toBe(404);
      expect(again.body.message).not.toMatch(/Buy milk|Buy eggs/);
    });
  });
});

/**
 * Feature 5 — Todo Due Date
 * Spec: features/feature-5-todo-due-date.md
 */
describe("Feature 5 — Todo Due Date", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const response = await createTodo(user.token, list.id, "Buy milk", {
        dueDate: "2026-07-15",
      });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBe("2026-07-15");
      expect(response.body.title).toBe("Buy milk");

      const listed = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set(auth(user.token));
      expect(listed.status).toBe(200);
      expect(listed.body[0].dueDate).toBe("2026-07-15");
    });

    it("User adds a todo without a due date", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const response = await createTodo(user.token, list.id, "Buy milk");

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBeNull();

      const stored = await db.todo.findByPk(response.body.id);
      expect(stored.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const response = await createTodo(user.token, list.id, "Task", {
        dueDate: "not-a-date",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });

      const stored = await db.todo.findAll();
      expect(stored).toHaveLength(0);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk");

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: "2026-07-20" });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBe("2026-07-20");

      const titleOnly = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ title: "Buy oat milk" });

      expect(titleOnly.status).toBe(200);
      expect(titleOnly.body.title).toBe("Buy oat milk");
      expect(titleOnly.body.dueDate).toBe("2026-07-20");
    });

    it("User clears a due date when editing a todo", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk", {
        dueDate: "2026-07-20",
      });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: null });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBeNull();

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on update", async () => {
      const user = await register(userA);
      const list = await createList(user.token, "Groceries");
      const created = await createTodo(user.token, list.id, "Buy milk", {
        dueDate: "2026-07-15",
      });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: "2026-99-99" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Due date must be a valid date in YYYY-MM-DD format.",
      });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.dueDate).toBe("2026-07-15");
    });

    it("User cannot set due date on another user's todo", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const secret = await createList(other.token, "Secret");
      const created = await createTodo(other.token, secret.id, "Buy milk", {
        dueDate: "2026-07-01",
      });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set(auth(user.token))
        .send({ dueDate: "2026-07-15" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `Todo with id=${created.body.id} not found.`,
      });

      const stored = await db.todo.findByPk(created.body.id);
      expect(stored.dueDate).toBe("2026-07-01");
    });
  });
});

afterAll(async () => {
  await db.sequelize.close();
});
