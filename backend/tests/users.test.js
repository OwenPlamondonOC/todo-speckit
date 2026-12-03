/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import bcrypt from "bcryptjs";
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
  email: "b@example.com",
  username: "userb",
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

function profileBody(overrides = {}) {
  return {
    fName: "Jane",
    lName: "Doe",
    email: "jane@example.com",
    username: "jdoe",
    ...overrides,
  };
}

describe("Feature 4 — User Profile Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await db.sequelize.close();
  });

  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const user = await register(userA);

      const response = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send(
          profileBody({
            fName: " Janet ",
            lName: " Smith ",
            email: " janet@example.com ",
            username: " JSmith ",
          })
        );

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.userId,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(user.userId);
      expect(await bcrypt.compare("password123", stored.password)).toBe(true);

      const withPassword = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send(profileBody({
          fName: "Janet",
          lName: "Smith",
          email: "janet@example.com",
          username: "jsmith",
          password: "newpassword123",
        }));

      expect(withPassword.status).toBe(200);
      expect(withPassword.body.password).toBeUndefined();

      const rehashed = await db.user.unscoped().findByPk(user.userId);
      expect(await bcrypt.compare("newpassword123", rehashed.password)).toBe(true);
      expect(await bcrypt.compare("password123", rehashed.password)).toBe(false);
    });

    it("User fetches their own profile", async () => {
      const user = await register(userA);

      const response = await request(app)
        .get(`/todo/users/${user.userId}`)
        .set(auth(user.token));

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jane@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const owner = await register(userA);
      const other = await register(userB);

      const response = await request(app)
        .get(`/todo/users/${other.userId}`)
        .set(auth(owner.token));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `User with id=${other.userId} not found.`,
      });
    });

    it("User attempts to update another user's profile", async () => {
      const owner = await register(userA);
      const other = await register(userB);

      const response = await request(app)
        .put(`/todo/users/${other.userId}`)
        .set(auth(owner.token))
        .send(profileBody({ fName: "Hacked" }));

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        message: `User with id=${other.userId} not found.`,
      });

      const stored = await db.user.findByPk(other.userId);
      expect(stored.fName).toBe("Alex");
      expect(stored.username).toBe("userb");
    });

    it("Unauthenticated profile API request", async () => {
      const response = await request(app).get("/todo/users/1");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });

    it("Profile update rejects a password that is too short", async () => {
      const user = await register(userA);

      const response = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send({ password: "short" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "Password must be at least 8 characters.",
      });
    });

    it("Profile update rejects missing required fields", async () => {
      const user = await register(userA);

      const response = await request(app)
        .put(`/todo/users/${user.userId}`)
        .set(auth(user.token))
        .send({
          lName: "Doe",
          email: "jane@example.com",
          username: "jdoe",
        });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(user.userId);
      expect(stored.fName).toBe("Jane");
      expect(stored.email).toBe("jane@example.com");
    });

    it("Profile update rejects a duplicate username", async () => {
      const owner = await register(userA);
      const other = await register(userB);

      const response = await request(app)
        .put(`/todo/users/${owner.userId}`)
        .set(auth(owner.token))
        .send(profileBody({ username: "userb" }));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });

      const stored = await db.user.findByPk(other.userId);
      expect(stored.username).toBe("userb");
    });

    it("Profile update rejects a duplicate email", async () => {
      const owner = await register(userA);
      const other = await register(userB);

      const response = await request(app)
        .put(`/todo/users/${owner.userId}`)
        .set(auth(owner.token))
        .send(profileBody({ email: "b@example.com" }));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });

      const stored = await db.user.findByPk(other.userId);
      expect(stored.email).toBe("b@example.com");
    });

    it("Unauthenticated profile update API request", async () => {
      const response = await request(app).put("/todo/users/1").send(profileBody());

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/);
    });
  });
});
