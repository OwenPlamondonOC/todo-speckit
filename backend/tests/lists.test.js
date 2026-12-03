/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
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

async function createList(token, name, extra = {}) {
  return request(app).post("/todo/lists").set(auth(token)).send({ name, ...extra });
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const user = await register(userA);
      const response = await createList(user.token, "Groceries");

      expect(response.status).toBe(201);
      expect(response.body.id).toEqual(expect.any(Number));
      expect(response.body.name).toBe("Groceries");
      expect(response.body.userId).toBe(user.userId);

      const lists = await request(app).get("/todo/lists").set(auth(user.token));
      expect(lists.body.map((list) => list.name)).toContain("Groceries");
    });

    it("User creates a list with an empty name", async () => {
      const user = await register(userA);

      const empty = await createList(user.token, "   ");
      expect(empty.status).toBe(400);
      expect(empty.body).toEqual({ message: "List name is required." });

      const missing = await request(app).post("/todo/lists").set(auth(user.token)).send({});
      expect(missing.status).toBe(400);
      expect(missing.body).toEqual({ message: "List name is required." });

      const stored = await db.list.findAll();
      expect(stored).toHaveLength(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const user = await register(userA);
      const response = await createList(user.token, "a".repeat(101));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "List name must be 100 characters or fewer.",
      });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const user = await register(userA);
      await createList(user.token, "Work");
      await createList(user.token, "Personal");

      const response = await request(app).get("/todo/lists").set(auth(user.token));

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const owner = await register(userA);
      const other = await register(userB);
      await createList(other.token, "Secret Project");
      await createList(owner.token, "Work");

      const response = await request(app).get("/todo/lists").set(auth(owner.token));

      expect(response.status).toBe(200);
      expect(response.body.every((list) => list.userId === owner.userId)).toBe(true);
      expect(response.body.map((list) => list.name)).not.toContain("Secret Project");
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const user = await register(userA);
      const created = await createList(user.token, "Groceries");

      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(auth(user.token))
        .send({ name: "Shopping" });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe("Shopping");
      expect(response.body.id).toBe(created.body.id);

      const lists = await request(app).get("/todo/lists").set(auth(user.token));
      expect(lists.body.map((list) => list.name)).toEqual(["Shopping"]);
    });

    it("User deletes a list", async () => {
      const user = await register(userA);
      const created = await createList(user.token, "Groceries");

      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(auth(user.token));

      expect([200, 204]).toContain(response.status);

      const lists = await request(app).get("/todo/lists").set(auth(user.token));
      expect(lists.body).toEqual([]);
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const created = await createList(other.token, "Secret Project");

      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set(auth(user.token))
        .send({ name: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `List with id=${created.body.id} not found.`,
      });

      const stored = await db.list.findByPk(created.body.id);
      expect(stored.name).toBe("Secret Project");
    });

    it("User attempts to delete another user's list", async () => {
      const user = await register(userA);
      const other = await register(userB);
      const created = await createList(other.token, "Secret Project");

      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set(auth(user.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `List with id=${created.body.id} not found.`,
      });

      const stored = await db.list.findByPk(created.body.id);
      expect(stored).not.toBeNull();
      expect(stored.name).toBe("Secret Project");
    });

    it("Client cannot assign a list to another user on create", async () => {
      const user = await register(userA);
      const response = await createList(user.token, "Groceries", { userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(user.userId);
      expect(response.body.userId).not.toBe(999);

      const stored = await db.list.findByPk(response.body.id);
      expect(stored.userId).toBe(user.userId);
    });

    it("Unauthenticated API request to lists", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });
});
