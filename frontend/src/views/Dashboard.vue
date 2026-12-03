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

const nameRules = [(value) => !!value?.trim() || "List name is required."];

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
  </v-container>
</template>
