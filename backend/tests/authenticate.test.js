/**
 * Feature 1: User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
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

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const registered = await request(app).post("/todo/register").send(userA);
      const token = registered.body.token;

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(registered.body.token).toEqual(expect.any(String));
    });

    it("Protected API request succeeds with a valid session", async () => {
      const registeredA = await request(app).post("/todo/register").send(userA);
      const registeredB = await request(app).post("/todo/register").send(userB);

      expect(registeredB.status).toBe(201);

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${registeredA.body.token}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.filter((list) => list.userId !== registeredA.body.userId)).toEqual([]);
    });

    it("Expired or invalid session token", async () => {
      const registered = await request(app).post("/todo/register").send(userA);

      await db.session.update(
        { expirationDate: new Date(Date.now() - 60 * 1000) },
        { where: { userId: registered.body.userId } }
      );

      const expired = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${registered.body.token}`);

      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/);

      const invalid = await request(app)
        .get("/todo/lists")
        .set("Authorization", "Bearer not-a-session-token");

      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });
});
