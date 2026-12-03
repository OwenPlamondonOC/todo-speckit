/**
 * Feature 1: User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 *
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import router from "../src/router.js";
import Utils from "../src/config/utils.js";

const session = {
  userId: 1,
  username: "jdoe",
  email: "jdoe@example.com",
  fName: "Jane",
  lName: "Doe",
  role: "worker",
  token: "session-token",
};

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(async () => {
    localStorage.clear();
    await router.push("/login");
    await router.isReady();
    await flushPromises();
  });

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("Signed-in user visits login page", async () => {
      Utils.setStore("user", session);
      await router.push({ name: "register" });
      await router.push({ name: "login" });
      await flushPromises();

      expect(router.currentRoute.value.name).toBe("home");
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      Utils.removeItem("user");
      await router.push({ name: "home" });
      await flushPromises();

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});

describe("Feature 2 — Todo List Management", () => {
  beforeEach(async () => {
    localStorage.clear();
    await router.push("/login");
    await router.isReady();
    await flushPromises();
  });

  describe("US-2.5 — Private lists only", () => {
    it("Unauthenticated user accesses the dashboard", async () => {
      Utils.removeItem("user");
      await router.push({ name: "home" });
      await flushPromises();

      expect(router.currentRoute.value.name).toBe("login");
    });
  });
});
