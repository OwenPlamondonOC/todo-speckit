/**
 * Feature 1: User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import Register from "../src/views/Register.vue";
import authServices from "../src/services/authServices.js";
import { createTestRouter, mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    registerUser: vi.fn(),
  },
}));

async function fillByLabel(wrapper, labelText, value) {
  const label = wrapper
    .findAll("label")
    .find((node) => node.text().trim() === labelText && node.attributes("for"));
  const input = wrapper.get(`#${label.attributes("for")}`);
  await input.setValue(value);
}

async function mountRegister() {
  const router = await createTestRouter("/register");
  return mountWithPlugins(Register, { router });
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
    authServices.registerUser.mockReset();
  });

  describe("US-1.1 — Registration", () => {
    it("User submits registration with invalid email format", async () => {
      const { wrapper } = await mountRegister();
      await fillByLabel(wrapper, "First name", "Jane");
      await fillByLabel(wrapper, "Last name", "Doe");
      await fillByLabel(wrapper, "Email", "notanemail");
      await fillByLabel(wrapper, "Username", "jdoe");
      await fillByLabel(wrapper, "Password", "password123");
      await fillByLabel(wrapper, "Confirm password", "password123");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Enter a valid email address.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with missing username", async () => {
      const { wrapper } = await mountRegister();
      await fillByLabel(wrapper, "First name", "Jane");
      await fillByLabel(wrapper, "Last name", "Doe");
      await fillByLabel(wrapper, "Email", "jdoe@example.com");
      await fillByLabel(wrapper, "Password", "password123");
      await fillByLabel(wrapper, "Confirm password", "password123");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with password too short", async () => {
      const { wrapper } = await mountRegister();
      await fillByLabel(wrapper, "First name", "Jane");
      await fillByLabel(wrapper, "Last name", "Doe");
      await fillByLabel(wrapper, "Email", "jdoe@example.com");
      await fillByLabel(wrapper, "Username", "jdoe");
      await fillByLabel(wrapper, "Password", "short");
      await fillByLabel(wrapper, "Confirm password", "short");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Password must be at least 8 characters.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });

    it("User submits registration with mismatched passwords", async () => {
      const { wrapper } = await mountRegister();
      await fillByLabel(wrapper, "First name", "Jane");
      await fillByLabel(wrapper, "Last name", "Doe");
      await fillByLabel(wrapper, "Email", "jdoe@example.com");
      await fillByLabel(wrapper, "Username", "jdoe");
      await fillByLabel(wrapper, "Password", "password123");
      await fillByLabel(wrapper, "Confirm password", "password456");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Passwords do not match.");
      expect(authServices.registerUser).not.toHaveBeenCalled();
    });
  });
});
