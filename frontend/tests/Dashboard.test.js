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
    getTodos: vi.fn(),
    createTodo: vi.fn(),
    updateTodo: vi.fn(),
    deleteTodo: vi.fn(),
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
    todoServices.getTodos.mockReset();
    todoServices.createTodo.mockReset();
    todoServices.updateTodo.mockReset();
    todoServices.deleteTodo.mockReset();
    todoServices.getLists.mockResolvedValue({ data: [] });
    todoServices.getTodos.mockResolvedValue({ data: [] });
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

const milk = {
  id: 10,
  listId: 1,
  title: "Buy milk",
  completed: false,
  userId: 42,
  createdAt: "2026-07-02T12:05:00.000Z",
  updatedAt: "2026-07-02T12:05:00.000Z",
};

function itemsButton(name) {
  return document.querySelector(`[aria-label="View items for ${name}"]`);
}

async function openItems(name) {
  itemsButton(name).click();
  await flushPromises();
}

function titleNode(title) {
  return [...document.querySelectorAll(".v-list-item-title")].find(
    (node) => node.textContent.trim() === title
  );
}

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(() => {
    localStorage.clear();
    Utils.setStore("user", session);
    document.body.innerHTML = "";
    todoServices.getLists.mockReset();
    todoServices.createList.mockReset();
    todoServices.updateList.mockReset();
    todoServices.deleteList.mockReset();
    todoServices.getTodos.mockReset();
    todoServices.createTodo.mockReset();
    todoServices.updateTodo.mockReset();
    todoServices.deleteTodo.mockReset();
    todoServices.getLists.mockResolvedValue({ data: [groceries] });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [milk] });
      todoServices.createTodo.mockResolvedValue({ status: 201, data: milk });

      await mountDashboard();
      await openItems("Groceries");
      clickButton("+ Add Item");
      await flushPromises();
      await fillByLabel("Todo title", "Buy milk");
      clickButton("Add");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, { title: "Buy milk" });
      expect(document.body.textContent).toContain("Buy milk");
    });

    it("User adds a todo with an empty title", async () => {
      await mountDashboard();
      await openItems("Groceries");
      clickButton("+ Add Item");
      await flushPromises();
      clickButton("Add");
      await flushPromises();

      expect(document.body.textContent).toContain("Todo title is required.");
      expect(todoServices.createTodo).not.toHaveBeenCalled();
    });

    it("Add item is only available inside the items dialog", async () => {
      await mountDashboard();

      expect(document.body.textContent).not.toContain("+ Add Item");
      expect(
        [...document.querySelectorAll("label")].some((node) => node.textContent.trim() === "Todo title")
      ).toBe(false);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("List items dialog shows empty state", async () => {
      const personal = { id: 2, name: "Personal", userId: 42 };
      todoServices.getLists.mockResolvedValue({ data: [personal] });
      todoServices.getTodos.mockResolvedValue({ data: [] });

      await mountDashboard();
      await openItems("Personal");

      expect(document.body.textContent).toContain("No todos in this list yet.");
    });

    it("User opens items for different lists", async () => {
      const personal = { id: 2, name: "Personal", userId: 42 };
      const work = { id: 3, name: "Work", userId: 42 };
      todoServices.getLists.mockResolvedValue({ data: [personal, work] });
      todoServices.getTodos.mockImplementation(async (listId) => {
        if (listId === personal.id) {
          return { data: [{ id: 11, listId: 2, title: "Call mom", completed: false, userId: 42 }] };
        }

        return {
          data: [
            { id: 12, listId: 3, title: "Email client", completed: false, userId: 42 },
            { id: 13, listId: 3, title: "Write report", completed: false, userId: 42 },
          ],
        };
      });

      await mountDashboard();
      await openItems("Personal");

      expect(document.body.textContent).toContain("Call mom");
      expect(document.body.textContent).not.toContain("Email client");
      expect(document.body.textContent).not.toContain("Write report");

      clickButton("Close");
      await flushPromises();
      await openItems("Work");

      expect(document.body.textContent).toContain("Email client");
      expect(document.body.textContent).toContain("Write report");
      expect(document.body.textContent).not.toContain("Call mom");
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const done = { ...milk, completed: true };
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [milk] })
        .mockResolvedValueOnce({ data: [done] });
      todoServices.updateTodo.mockResolvedValue({ status: 200, data: done });

      await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Completed: Buy milk"]').click();
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: true });
      expect(titleNode("Buy milk").className).toContain("text-decoration-line-through");
    });

    it("User marks a completed todo as incomplete", async () => {
      const done = { ...milk, completed: true };
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [done] })
        .mockResolvedValueOnce({ data: [milk] });
      todoServices.updateTodo.mockResolvedValue({ status: 200, data: milk });

      await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Completed: Buy milk"]').click();
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, { completed: false });
      expect(titleNode("Buy milk").className).not.toContain("text-decoration-line-through");
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const oat = { ...milk, title: "Buy oat milk" };
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [milk] })
        .mockResolvedValueOnce({ data: [oat] });
      todoServices.updateTodo.mockResolvedValue({ status: 200, data: oat });

      await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Edit Buy milk"]').click();
      await flushPromises();
      await fillByLabel("Todo title", "Buy oat milk");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy oat milk",
        dueDate: null,
      });
      expect(document.body.textContent).toContain("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [milk] })
        .mockResolvedValueOnce({ data: [] });
      todoServices.deleteTodo.mockResolvedValue({ status: 204 });

      await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Delete Buy milk"]').click();
      await flushPromises();
      clickButton("Delete");
      await flushPromises();

      expect(todoServices.deleteTodo).toHaveBeenCalledWith(10);
      expect(document.body.textContent).not.toContain("Buy milk");
      expect(document.body.textContent).toContain("No todos in this list yet.");
    });
  });
});

/**
 * Feature 5 — Todo Due Date
 * Spec: features/feature-5-todo-due-date.md
 */
function yesterdayValue() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function dueDateNode() {
  return document.querySelector(".due-date");
}

describe("Feature 5 — Todo Due Date", () => {
  beforeEach(() => {
    localStorage.clear();
    Utils.setStore("user", session);
    document.body.innerHTML = "";
    todoServices.getLists.mockReset();
    todoServices.createList.mockReset();
    todoServices.updateList.mockReset();
    todoServices.deleteList.mockReset();
    todoServices.getTodos.mockReset();
    todoServices.createTodo.mockReset();
    todoServices.updateTodo.mockReset();
    todoServices.deleteTodo.mockReset();
    todoServices.getLists.mockResolvedValue({ data: [groceries] });
    todoServices.getTodos.mockResolvedValue({ data: [] });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const dated = { ...milk, dueDate: "2026-07-15" };
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [] })
        .mockResolvedValueOnce({ data: [dated] });
      todoServices.createTodo.mockResolvedValue({ status: 201, data: dated });

      await mountDashboard();
      await openItems("Groceries");
      clickButton("+ Add Item");
      await flushPromises();
      await fillByLabel("Todo title", "Buy milk");
      await fillByLabel("Due date", "2026-07-15");
      clickButton("Add");
      await flushPromises();

      expect(todoServices.createTodo).toHaveBeenCalledWith(1, {
        title: "Buy milk",
        dueDate: "2026-07-15",
      });
      expect(dueDateNode().textContent).toContain("Jul 15, 2026");
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const dated = { ...milk, dueDate: "2026-07-20" };
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [milk] })
        .mockResolvedValueOnce({ data: [dated] });
      todoServices.updateTodo.mockResolvedValue({ status: 200, data: dated });

      await mountDashboard();
      await openItems("Groceries");
      document.querySelector('[aria-label="Edit Buy milk"]').click();
      await flushPromises();
      await fillByLabel("Due date", "2026-07-20");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: "2026-07-20",
      });
      expect(dueDateNode().textContent).toContain("Jul 20, 2026");
    });

    it("User clears a due date when editing a todo", async () => {
      const dated = { ...milk, dueDate: "2026-07-20" };
      todoServices.getTodos
        .mockResolvedValueOnce({ data: [dated] })
        .mockResolvedValueOnce({ data: [milk] });
      todoServices.updateTodo.mockResolvedValue({ status: 200, data: { ...milk, dueDate: null } });

      await mountDashboard();
      await openItems("Groceries");
      expect(dueDateNode().textContent).toContain("Jul 20, 2026");
      document.querySelector('[aria-label="Edit Buy milk"]').click();
      await flushPromises();
      await fillByLabel("Due date", "");
      clickButton("Save");
      await flushPromises();

      expect(todoServices.updateTodo).toHaveBeenCalledWith(10, {
        title: "Buy milk",
        dueDate: null,
      });
      expect(dueDateNode()).toBeNull();
    });
  });

  describe("US-5.4 — Spot overdue todos", () => {
    it("Incomplete todo past due date is styled as overdue", async () => {
      const overdue = { ...milk, completed: false, dueDate: yesterdayValue() };
      todoServices.getTodos.mockResolvedValue({ data: [overdue] });

      await mountDashboard();
      await openItems("Groceries");

      expect(dueDateNode()).toBeTruthy();
      expect(dueDateNode().className).toContain("text-error");
    });

    it("Completed todo past due date is not styled as overdue", async () => {
      const done = { ...milk, completed: true, dueDate: yesterdayValue() };
      todoServices.getTodos.mockResolvedValue({ data: [done] });

      await mountDashboard();
      await openItems("Groceries");

      expect(dueDateNode()).toBeTruthy();
      expect(dueDateNode().className).not.toContain("text-error");
    });
  });
});
