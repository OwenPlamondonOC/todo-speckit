<script setup>
import { onMounted, ref } from "vue";
import todoServices from "../services/todoServices.js";

const lists = ref([]);
const loading = ref(true);
const errorMessage = ref("");

const addOpen = ref(false);
const newName = ref("");
const addForm = ref(null);
const creating = ref(false);

const editOpen = ref(false);
const editName = ref("");
const editForm = ref(null);
const editingList = ref(null);
const saving = ref(false);

const deleteOpen = ref(false);
const deletingList = ref(null);
const deleting = ref(false);

const itemsOpen = ref(false);
const itemsList = ref(null);
const todos = ref([]);
const todosLoading = ref(false);
const todoError = ref("");

const addItemOpen = ref(false);
const newTitle = ref("");
const newDueDate = ref("");
const addItemForm = ref(null);
const creatingTodo = ref(false);

const editItemOpen = ref(false);
const editTitle = ref("");
const editDueDate = ref("");
const editItemForm = ref(null);
const editingTodo = ref(null);
const savingTodo = ref(false);

const deleteItemOpen = ref(false);
const deletingTodo = ref(null);
const deletingItem = ref(false);

const nameRules = [(value) => !!value?.trim() || "List name is required."];
const titleRules = [(value) => !!value?.trim() || "Todo title is required."];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function isCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map((part) => Number(part));
  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

const dueDateRules = [
  (value) =>
    !value ||
    isCalendarDate(value) ||
    "Due date must be a valid date in YYYY-MM-DD format.",
];

function formatDueDate(value) {
  const [year, month, day] = value.split("-").map((part) => Number(part));
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function isOverdue(todo) {
  if (todo.completed || !todo.dueDate) {
    return false;
  }

  const today = new Date();
  const todayValue = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return todo.dueDate < todayValue;
}

async function loadLists() {
  loading.value = true;
  errorMessage.value = "";

  try {
    const response = await todoServices.getLists();
    lists.value = response.data;
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not load lists.";
  } finally {
    loading.value = false;
  }
}

function openAdd() {
  newName.value = "";
  addOpen.value = true;
}

async function createList() {
  const { valid } = await addForm.value.validate();

  if (!valid) {
    return;
  }

  creating.value = true;
  errorMessage.value = "";

  try {
    await todoServices.createList({ name: newName.value.trim() });
    addOpen.value = false;
    await loadLists();
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not create list.";
  } finally {
    creating.value = false;
  }
}

function openEdit(list) {
  editingList.value = list;
  editName.value = list.name;
  editOpen.value = true;
}

async function saveEdit() {
  const { valid } = await editForm.value.validate();

  if (!valid) {
    return;
  }

  saving.value = true;
  errorMessage.value = "";

  try {
    await todoServices.updateList(editingList.value.id, { name: editName.value.trim() });
    editOpen.value = false;
    await loadLists();
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not rename list.";
  } finally {
    saving.value = false;
  }
}

function openDelete(list) {
  deletingList.value = list;
  deleteOpen.value = true;
}

async function confirmDelete() {
  deleting.value = true;
  errorMessage.value = "";

  try {
    await todoServices.deleteList(deletingList.value.id);
    deleteOpen.value = false;
    await loadLists();
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Could not delete list.";
  } finally {
    deleting.value = false;
  }
}

async function loadTodos() {
  if (!itemsList.value) {
    return;
  }

  todosLoading.value = true;
  todoError.value = "";

  try {
    const response = await todoServices.getTodos(itemsList.value.id);
    todos.value = response.data;
  } catch (error) {
    todoError.value = error.response?.data?.message || "Could not load todos.";
    todos.value = [];
  } finally {
    todosLoading.value = false;
  }
}

async function openItems(list) {
  itemsList.value = list;
  todos.value = [];
  itemsOpen.value = true;
  await loadTodos();
}

function openAddItem() {
  newTitle.value = "";
  newDueDate.value = "";
  addItemOpen.value = true;
}

async function createTodo() {
  const { valid } = await addItemForm.value.validate();

  if (!valid) {
    return;
  }

  creatingTodo.value = true;
  todoError.value = "";

  try {
    const payload = { title: newTitle.value.trim() };

    if (newDueDate.value) {
      payload.dueDate = newDueDate.value;
    }

    await todoServices.createTodo(itemsList.value.id, payload);
    addItemOpen.value = false;
    await loadTodos();
  } catch (error) {
    todoError.value = error.response?.data?.message || "Could not add todo.";
  } finally {
    creatingTodo.value = false;
  }
}

function openEditItem(todo) {
  editingTodo.value = todo;
  editTitle.value = todo.title;
  editDueDate.value = todo.dueDate || "";
  editItemOpen.value = true;
}

async function saveTodo() {
  const { valid } = await editItemForm.value.validate();

  if (!valid) {
    return;
  }

  savingTodo.value = true;
  todoError.value = "";

  try {
    await todoServices.updateTodo(editingTodo.value.id, {
      title: editTitle.value.trim(),
      dueDate: editDueDate.value || null,
    });
    editItemOpen.value = false;
    await loadTodos();
  } catch (error) {
    todoError.value = error.response?.data?.message || "Could not update todo.";
  } finally {
    savingTodo.value = false;
  }
}

async function setCompleted(todo, completed) {
  todoError.value = "";

  try {
    await todoServices.updateTodo(todo.id, { completed });
    await loadTodos();
  } catch (error) {
    todoError.value = error.response?.data?.message || "Could not update todo.";
  }
}

function openDeleteItem(todo) {
  deletingTodo.value = todo;
  deleteItemOpen.value = true;
}

async function confirmDeleteItem() {
  deletingItem.value = true;
  todoError.value = "";

  try {
    await todoServices.deleteTodo(deletingTodo.value.id);
    deleteItemOpen.value = false;
    await loadTodos();
  } catch (error) {
    todoError.value = error.response?.data?.message || "Could not delete todo.";
  } finally {
    deletingItem.value = false;
  }
}

onMounted(loadLists);
</script>

<template>
  <v-container class="py-8">
    <v-row align="center" class="mb-4">
      <v-col>
        <h1 class="text-h4">My Lists</h1>
      </v-col>
      <v-col cols="auto">
        <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAdd">
          + New List
        </v-btn>
      </v-col>
    </v-row>

    <v-alert v-if="errorMessage" type="error" class="mb-4">
      {{ errorMessage }}
    </v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" />

    <p v-else-if="lists.length === 0" class="text-body-1">
      No lists yet. Create your first list.
    </p>

    <v-list v-else rounded="lg" class="bg-surface">
      <v-list-item v-for="list in lists" :key="list.id" :title="list.name">
        <template #append>
          <v-btn
            icon="mdi-format-list-checkbox"
            size="small"
            variant="text"
            :aria-label="`View items for ${list.name}`"
            @click="openItems(list)"
          />
          <v-btn
            icon="mdi-pencil"
            size="small"
            variant="text"
            aria-label="Edit list"
            @click="openEdit(list)"
          />
          <v-btn
            icon="mdi-delete"
            size="small"
            variant="text"
            aria-label="Delete list"
            @click="openDelete(list)"
          />
        </template>
      </v-list-item>
    </v-list>

    <v-dialog v-model="addOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>New list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="addForm" @submit.prevent="createList">
            <v-text-field v-model="newName" label="List name" :rules="nameRules" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="addOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="creating"
            @click="createList"
          >
            Create
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Rename list</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="editForm" @submit.prevent="saveEdit">
            <v-text-field v-model="editName" label="List name" :rules="nameRules" />
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="editOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
            @click="saveEdit"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Delete list</v-card-title>
        </v-card-item>
        <v-card-text>Delete this list?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="deleteOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="deleting"
            @click="confirmDelete"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="itemsOpen" max-width="640">
      <v-card>
        <v-card-item>
          <v-card-title>{{ itemsList?.name }} — Items</v-card-title>
          <template #append>
            <v-btn color="primary" variant="elevated" class="oc-cta" @click="openAddItem">
              + Add Item
            </v-btn>
          </template>
        </v-card-item>
        <v-card-text>
          <v-alert v-if="todoError" type="error" class="mb-4">
            {{ todoError }}
          </v-alert>
          <v-progress-linear v-if="todosLoading" indeterminate color="primary" />
          <p v-else-if="todos.length === 0" class="text-body-1">No todos in this list yet.</p>
          <v-list v-else>
            <v-list-item v-for="todo in todos" :key="todo.id">
              <template #prepend>
                <v-checkbox-btn
                  :model-value="todo.completed"
                  :aria-label="`Completed: ${todo.title}`"
                  @update:model-value="(value) => setCompleted(todo, value)"
                />
              </template>
              <v-list-item-title
                :class="{ 'text-decoration-line-through text-medium-emphasis': todo.completed }"
              >
                {{ todo.title }}
              </v-list-item-title>
              <v-list-item-subtitle v-if="todo.dueDate">
                <span class="due-date" :class="{ 'text-error': isOverdue(todo) }">
                  {{ formatDueDate(todo.dueDate) }}
                </span>
              </v-list-item-subtitle>
              <template #append>
                <v-btn
                  icon="mdi-pencil"
                  size="small"
                  variant="text"
                  :aria-label="`Edit ${todo.title}`"
                  @click="openEditItem(todo)"
                />
                <v-btn
                  icon="mdi-delete"
                  size="small"
                  variant="text"
                  :aria-label="`Delete ${todo.title}`"
                  @click="openDeleteItem(todo)"
                />
              </template>
            </v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="itemsOpen = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="addItemOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Add item</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="addItemForm" @submit.prevent="createTodo">
            <v-row>
              <v-col>
                <v-text-field v-model="newTitle" label="Todo title" :rules="titleRules" />
              </v-col>
              <v-col>
                <v-text-field
                  v-model="newDueDate"
                  label="Due date"
                  type="date"
                  :rules="dueDateRules"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="addItemOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="creatingTodo"
            @click="createTodo"
          >
            Add
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="editItemOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Edit item</v-card-title>
        </v-card-item>
        <v-card-text>
          <v-form ref="editItemForm" @submit.prevent="saveTodo">
            <v-row>
              <v-col>
                <v-text-field v-model="editTitle" label="Todo title" :rules="titleRules" />
              </v-col>
              <v-col>
                <v-text-field
                  v-model="editDueDate"
                  label="Due date"
                  type="date"
                  :rules="dueDateRules"
                />
              </v-col>
            </v-row>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="editItemOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="savingTodo"
            @click="saveTodo"
          >
            Save
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteItemOpen" max-width="480">
      <v-card>
        <v-card-item>
          <v-card-title>Delete todo</v-card-title>
        </v-card-item>
        <v-card-text>Delete this todo?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn color="secondary" variant="text" @click="deleteItemOpen = false">Cancel</v-btn>
          <v-btn
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="deletingItem"
            @click="confirmDeleteItem"
          >
            Delete
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-container>
</template>
