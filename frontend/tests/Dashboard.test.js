/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import { flushPromises } from "@vue/test-utils";
import Dashboard from "../src/views/Dashboard.vue";
import todoServices from "../src/services/todoServices.js";
import Utils from "../src/config/utils.js";
import { mountWithPlugins } from "./testUtils.js";

vi.mock("../src/services/todoServices.js", () => ({
  default: {
    getLists: vi.fn(),
    createList: vi.fn(),
    updateList: vi.fn(),
    deleteList: vi.fn(),
  },
}));

const session = {
  userId: 42,
  username: "jdoe",
  email: "jdoe@example.com",
  fName: "Jane",
  lName: "Doe",
  role: "worker",
  token: "session-token",
};

const groceries = {
  id: 1,
  name: "Groceries",
  userId: 42,
  createdAt: "2026-07-02T12:00:00.000Z",
  updatedAt: "2026-07-02T12:00:00.000Z",
};

async function mountDashboard() {
  const mounted = await mountWithPlugins(Dashboard, { attachTo: document.body });
  await flushPromises();
  return mounted;
}

async function fillByLabel(labelText, value) {
  const label = [...document.querySelectorAll("label")].find(
    (node) => node.textContent.trim() === labelText && node.getAttribute("for")
  );
  const input = document.getElementById(label.getAttribute("for"));
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

function clickButton(text) {
  const button = [...document.querySelectorAll("button")].find(
    (node) => node.textContent.trim() === text
  );
  button.click();
}

function listRow(name) {
  return [...document.querySelectorAll(".v-list-item")].find((node) =>
    node.textContent.includes(name)
  );
}

describe("Feature 2 — Todo List Management", () => {
  beforeEach(() => {
    localStorage.clear();
    Utils.setStore("user", session);
    document.body.innerHTML = "";
    todoServices.getLists.mockReset();
    todoServices.createList.mockReset();
    todoServices.updateList.mockReset();
    todoServices.deleteList.mockReset();
    todoServices.getLists.mockResolvedValue({ data: [] });
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      todoServices.createList.mockResolvedValue({
        status: 201,
        data: groceries,
      });
      todoServices.getLists
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [groceries] });

      const { wrapper } = await mountDashboard();
      clickButton("+ New List");
      await flushPromises();
      await fillByLabel("List name", "Groceries");
      clickButton("Create");
      await flushPromises();

      expect(todoServices.createList).toHaveBeenCalledWith({ name: "Groceries" });
      expect(document.body.textContent).toContain("Groceries");
      expect(wrapper.findComponent({ name: "VDialog" }).props("modelValue")).toBe(false);
    });

    it("User creates a list with an empty name", async () => {
      const { wrapper } = await mountDashboard();
      clickButton("+ New List");
      await flushPromises();
      clickButton("Create");
      await flushPromises();

      expect(document.body.textContent).toContain("List name is required.");
      expect(todoServices.createList).not.toHaveBeenCalled();
      expect(wrapper.exists()).toBe(true);
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      todoServices.getLists.mockResolvedValue({
        data: [
          { id: 2, name: "Personal", userId: 42 },
          { id: 3, name: "Work", userId: 42 },
        ],
      });

      await mountDashboard();

      expect(document.body.textContent).toContain("Personal");
      expect(document.body.textContent).toContain("Work");
      expect(document.querySelectorAll('[aria-label="Edit list"]').length).toBe(2);
      expect(document.querySelectorAll('[aria-label="Delete list"]').length).toBe(2);
    });

    it("User has no lists", async () => {
      await mountDashboard();

      expect(document.body.textContent).toContain("No lists yet. Create your first list.");
    });
  });

  describe("US-2.3 — Manage list rows", () => {
    it("List rows show edit and delete actions", async () => {
      todoServices.getLists.mockResolvedValue({ data: [groceries] });

      await mountDashboard();
      const row = listRow("Groceries");

      expect(row.querySelector('[aria-label="Edit list"]')).toBeTruthy();
      expect(row.querySelector('[aria-label="Delete list"]')).toBeTruthy();
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const shopping = { ...groceries, name: "Shopping" };
      todoServices.getLists
        .mockResolvedValueOnce({ data: [groceries] })
        .mockResolvedValueOnce({ data: [shopping] });
      todoServices.updateList.mockResolvedValue({ status: 200, data: shopping });

      await mountDashboard();
      listRow("Groceries").querySelector('[aria-label="Edit list"]').click();
      await flushPromises();
      await fillByLabel("List name", "Shopping");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateList).toHaveBeenCalledWith(1, { name: "Shopping" });
      expect(document.body.textContent).toContain("Shopping");
      expect(listRow("Groceries")).toBeUndefined();
    });

    it("User deletes a list", async () => {
      todoServices.getLists
        .mockResolvedValueOnce({ data: [groceries] })
        .mockResolvedValueOnce({ data: [] });
      todoServices.deleteList.mockResolvedValue({ status: 204 });

      await mountDashboard();
      listRow("Groceries").querySelector('[aria-label="Delete list"]').click();
      await flushPromises();
      clickButton("Delete");
      await flushPromises();

      expect(todoServices.deleteList).toHaveBeenCalledWith(1);
      expect(document.body.textContent).toContain("No lists yet. Create your first list.");
      expect(listRow("Groceries")).toBeUndefined();
    });
  });
});
