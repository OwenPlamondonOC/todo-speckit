/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import { defineComponent } from "vue";
import { flushPromises } from "@vue/test-utils";
import MenuBar from "../src/components/MenuBar.vue";
import authServices from "../src/services/authServices.js";
import userServices from "../src/services/userServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/authServices.js", () => ({
  default: {
    logoutUser: vi.fn(),
  },
}));

vi.mock("../src/services/userServices.js", () => ({
  default: {
    getUser: vi.fn(),
    updateUser: vi.fn(),
  },
}));

const session = {
  userId: 42,
  username: "jdoe",
  email: "jane@example.com",
  fName: "Jane",
  lName: "Doe",
  role: "worker",
  token: "session-token",
};

const profile = {
  id: 42,
  fName: "Jane",
  lName: "Doe",
  email: "jane@example.com",
  username: "jdoe",
  role: "worker",
};

const MenuHost = defineComponent({
  components: { MenuBar },
  template: "<v-app><MenuBar /></v-app>",
});

async function mountMenu() {
  mounted = await mountWithPlugins(MenuHost, { attachTo: document.body });
  await flushPromises();
  return mounted;
}

function clickButton(text) {
  const button = [...document.querySelectorAll("button")].find(
    (node) => node.textContent.trim() === text
  );
  button.click();
}

async function fillByLabel(labelText, value) {
  const label = [...document.querySelectorAll("label")].find(
    (node) => node.textContent.trim() === labelText && node.getAttribute("for")
  );
  const input = document.getElementById(label.getAttribute("for"));
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  await flushPromises();
}

async function openProfile() {
  document.querySelector('[aria-label="User profile"]').click();
  await flushPromises();
}

let mounted;

describe("Feature 4 — User Profile Management", () => {
  afterEach(() => {
    mounted?.wrapper.unmount();
  });

  beforeEach(() => {
    localStorage.clear();
    Utils.setStore("user", session);
    document.body.innerHTML = "";
    authServices.logoutUser.mockReset();
    userServices.getUser.mockReset();
    userServices.updateUser.mockReset();
    authServices.logoutUser.mockResolvedValue({ data: { message: "Signed out." } });
    userServices.getUser.mockResolvedValue({ data: profile });
  });

  describe("US-4.1 — View profile from the menu bar", () => {
    it("User opens the profile dropdown from the menu bar", async () => {
      await mountMenu();
      await openProfile();

      expect(document.body.textContent).toContain("Jane Doe");
      expect(document.body.textContent).toContain("jdoe");
      expect(document.body.textContent).toContain("jane@example.com");
      expect(document.body.textContent).toContain("Edit Profile");
      expect(document.body.textContent).toContain("Log out");
    });
  });

  describe("US-4.2 — Edit profile", () => {
    it("User opens the edit profile dialog", async () => {
      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();

      const firstName = document.getElementById(
        [...document.querySelectorAll("label")].find((node) => node.textContent.trim() === "First name").getAttribute("for")
      );

      expect(document.body.textContent).toContain("Edit Profile");
      expect(firstName.value).toBe("Jane");
      expect(document.querySelector('input[type="email"]').value).toBe("jane@example.com");
      expect(
        [...document.querySelectorAll("input")].some((input) => input.value === "Doe")
      ).toBe(true);
      expect(
        [...document.querySelectorAll("input")].some((input) => input.value === "jdoe")
      ).toBe(true);
      expect(userServices.getUser).toHaveBeenCalledWith(42);
    });

    it("User cancels the edit profile dialog", async () => {
      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();
      await fillByLabel("First name", "Janet");
      clickButton("Cancel");
      await flushPromises();

      expect(document.querySelector(".v-overlay--active")).toBeNull();
      expect(userServices.updateUser).not.toHaveBeenCalled();
      expect(Utils.getStore("user").fName).toBe("Jane");
    });

    it("User saves profile changes", async () => {
      const updated = {
        id: 42,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
        role: "worker",
      };
      userServices.updateUser.mockResolvedValue({ status: 200, data: updated });

      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();
      await fillByLabel("First name", "Janet");
      await fillByLabel("Last name", "Smith");
      await fillByLabel("Email", "janet@example.com");
      await fillByLabel("Username", "jsmith");
      clickButton("Save");
      await flushPromises();

      expect(userServices.updateUser).toHaveBeenCalledWith(42, {
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
      });
      expect(document.querySelector(".v-overlay--active")).toBeNull();
      expect(Utils.getStore("user")).toMatchObject({
        userId: 42,
        fName: "Janet",
        lName: "Smith",
        email: "janet@example.com",
        username: "jsmith",
        token: "session-token",
      });

      await openProfile();
      expect(document.body.textContent).toContain("Janet Smith");
      expect(document.body.textContent).toContain("jsmith");
      expect(document.body.textContent).toContain("janet@example.com");
    });

    it("User saves profile with invalid email format", async () => {
      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();
      await fillByLabel("Email", "notanemail");
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Enter a valid email address.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with mismatched passwords", async () => {
      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();
      await fillByLabel("New password", "password123");
      await fillByLabel("Confirm password", "different1");
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Passwords do not match.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("User saves profile with a password that is too short", async () => {
      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();
      await fillByLabel("New password", "short");
      await fillByLabel("Confirm password", "short");
      clickButton("Save");
      await flushPromises();

      expect(document.body.textContent).toContain("Password must be at least 8 characters.");
      expect(userServices.updateUser).not.toHaveBeenCalled();
    });

    it("Profile update API returns an error", async () => {
      userServices.updateUser.mockRejectedValue({
        response: {
          status: 400,
          data: { message: "Username is already taken." },
        },
      });

      await mountMenu();
      await openProfile();
      clickButton("Edit Profile");
      await flushPromises();
      clickButton("Save");
      await flushPromises();

      const alert = document.querySelector(".v-alert");
      expect(alert?.textContent).toContain("Username is already taken.");
      expect(document.body.textContent).toContain("Save");
      expect(Utils.getStore("user").username).toBe("jdoe");
    });
  });

  describe("US-4.3 — Log out from profile", () => {
    it("User logs out from the profile dropdown", async () => {
      const { router } = await mountMenu();
      await openProfile();
      const logOut = [...document.querySelectorAll(".v-list-item")].find((node) =>
        node.textContent.includes("Log out")
      );
      logOut.click();
      await vi.waitFor(() => {
        expect(router.currentRoute.value.name).toBe("login");
      });

      expect(authServices.logoutUser).toHaveBeenCalled();
      expect(Utils.getStore("user")).toBeNull();
    });
  });

  describe("US-4.4 — Single logout entry point", () => {
    it("Menu bar does not show Sign out", async () => {
      await mountMenu();

      const signOut = [...document.querySelectorAll("button")].find(
        (node) => node.textContent.trim() === "Sign out"
      );
      expect(signOut).toBeUndefined();
    });
  });
});
