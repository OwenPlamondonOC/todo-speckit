/**
 * Feature 1: User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../server.js";
import db from "../app/models/index.js";
import { syncTestDatabase } from "./helpers.js";

const validRegistration = {
  fName: "Jane",
  lName: "Doe",
  email: "jdoe@example.com",
  username: "jdoe",
  password: "password123",
};

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-1.1 — Registration", () => {
    it("User registers with valid information", async () => {
      const response = await request(app).post("/todo/register").send({
        ...validRegistration,
        username: "JDoe",
      });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        username: "jdoe",
        email: "jdoe@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
      });
      expect(response.body.userId).toEqual(expect.any(Number));
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findOne({ where: { username: "jdoe" } });
      expect(stored.password).not.toBe("password123");
      expect(await bcrypt.compare("password123", stored.password)).toBe(true);

      const sessions = await db.session.findAll({ where: { userId: stored.id } });
      expect(sessions).toHaveLength(1);
      expect(sessions[0].token).toBe(response.body.token);
    });

    it("User submits registration with missing email", async () => {
      const response = await request(app).post("/todo/register").send({
        ...validRegistration,
        email: "   ",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is required." });
      expect(await db.user.count()).toBe(0);
    });

    it("User submits registration with password too short", async () => {
      const response = await request(app).post("/todo/register").send({
        ...validRegistration,
        password: "short",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
      expect(await db.user.count()).toBe(0);
    });

    it("User registers with a duplicate username", async () => {
      await request(app).post("/todo/register").send(validRegistration);

      const response = await request(app).post("/todo/register").send({
        ...validRegistration,
        email: "other@example.com",
        username: "jdoe",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });
    });

    it("User registers with a duplicate email", async () => {
      await request(app).post("/todo/register").send({
        ...validRegistration,
        email: "jane@example.com",
      });

      const response = await request(app).post("/todo/register").send({
        ...validRegistration,
        email: "jane@example.com",
        username: "janedoe",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      await request(app).post("/todo/register").send(validRegistration);

      const first = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "password123",
      });
      const second = await request(app).post("/todo/login").send({
        username: " JDOE ",
        password: "password123",
      });

      expect(first.status).toBe(200);
      expect(first.body).toMatchObject({
        username: "jdoe",
        role: "worker",
      });
      expect(first.body.userId).toEqual(expect.any(Number));
      expect(first.body.token).toEqual(expect.any(String));
      expect(first.body.password).toBeUndefined();

      expect(second.status).toBe(200);
      expect(second.body.token).toBe(first.body.token);

      const sessions = await db.session.findAll({ where: { userId: first.body.userId } });
      const active = sessions.filter((session) => session.token);
      expect(active).toHaveLength(1);
    });

    it("User signs in with invalid password", async () => {
      await request(app).post("/todo/register").send(validRegistration);

      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "wrong-password",
      });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Invalid username or password." });
    });

    it("User signs in with missing username", async () => {
      const response = await request(app).post("/todo/login").send({
        username: "  ",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "   ",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const registered = await request(app).post("/todo/register").send(validRegistration);
      const token = registered.body.token;

      const response = await request(app)
        .post("/todo/logout")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);

      const stored = await db.session.findOne({ where: { userId: registered.body.userId } });
      expect(stored.token).toBe("");

      const protectedResponse = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${token}`);

      expect(protectedResponse.status).toBe(401);
    });
  });
});
