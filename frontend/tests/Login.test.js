/**
 * Feature 1: User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import { flushPromises } from "@vue/test-utils";
import Login from "../src/views/Login.vue";
import authServices from "../src/services/authServices.js";
import { createTestRouter, mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    loginUser: vi.fn(),
  },
}));

async function fillByLabel(wrapper, labelText, value) {
  const label = wrapper
    .findAll("label")
    .find((node) => node.text().trim() === labelText && node.attributes("for"));
  const input = wrapper.get(`#${label.attributes("for")}`);
  await input.setValue(value);
}

async function mountLogin() {
  const router = await createTestRouter("/login");
  const mounted = await mountWithPlugins(Login, { router });
  return mounted;
}

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(() => {
    localStorage.clear();
    authServices.loginUser.mockReset();
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with invalid password", async () => {
      authServices.loginUser.mockRejectedValue({
        response: {
          status: 401,
          data: { message: "Invalid username or password." },
        },
      });

      const { wrapper, router } = await mountLogin();
      await fillByLabel(wrapper, "Username", "jdoe");
      await fillByLabel(wrapper, "Password", "wrong-password");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Invalid username or password.");
      expect(wrapper.find(".v-alert").exists()).toBe(true);
      expect(router.currentRoute.value.name).toBe("login");
    });

    it("User signs in with missing username", async () => {
      const { wrapper } = await mountLogin();
      await fillByLabel(wrapper, "Password", "password123");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Username is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });

    it("User signs in with missing password", async () => {
      const { wrapper } = await mountLogin();
      await fillByLabel(wrapper, "Username", "jdoe");
      await wrapper.get("form").trigger("submit");
      await flushPromises();

      expect(wrapper.text()).toContain("Password is required.");
      expect(authServices.loginUser).not.toHaveBeenCalled();
    });
  });
});
