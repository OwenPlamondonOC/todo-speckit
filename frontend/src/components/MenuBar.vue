<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import userServices from "../services/userServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const signingOut = ref(false);
const menuOpen = ref(false);
const editOpen = ref(false);
const saving = ref(false);
const errorMessage = ref("");
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");

const displayName = computed(() => {
  const current = user.value;

  if (!current) {
    return "";
  }

  const name = [current.fName, current.lName].filter(Boolean).join(" ").trim();
  return name || current.username || "";
});

const requiredName = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) => !value || value.length >= 8 || "Password must be at least 8 characters.",
];
const confirmPasswordRules = [
  (value) => (value || "") === (password.value || "") || "Passwords do not match.",
];

function refreshUser() {
  user.value = Utils.getStore("user");
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
});

function applyProfile(profile) {
  fName.value = profile?.fName || "";
  lName.value = profile?.lName || "";
  email.value = profile?.email || "";
  username.value = profile?.username || "";
}

async function openEdit() {
  errorMessage.value = "";
  password.value = "";
  confirmPassword.value = "";
  applyProfile(user.value);
  editOpen.value = true;
  menuOpen.value = false;

  const userId = user.value?.userId;

  if (!userId) {
    return;
  }

  try {
    const response = await userServices.getUser(userId);

    if (editOpen.value) {
      applyProfile(response.data);
    }
  } catch {
    // Session values stay in the form when the profile request fails.
  }
}

function cancelEdit() {
  editOpen.value = false;
  errorMessage.value = "";
}

async function saveProfile() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();

  if (!valid) {
    return;
  }

  const payload = {
    fName: fName.value.trim(),
    lName: lName.value.trim(),
    email: email.value.trim(),
    username: username.value.trim(),
  };

  if (password.value) {
    payload.password = password.value;
  }

  saving.value = true;

  try {
    const response = await userServices.updateUser(user.value.userId, payload);
    const stored = Utils.getStore("user") || {};
    Utils.setStore("user", {
      ...stored,
      userId: response.data.id ?? stored.userId,
      fName: response.data.fName,
      lName: response.data.lName,
      email: response.data.email,
      username: response.data.username,
      role: response.data.role ?? stored.role,
    });
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    editOpen.value = false;
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Profile could not be updated.";
  } finally {
    saving.value = false;
  }
}

async function signOut() {
  signingOut.value = true;

  try {
    await authServices.logoutUser();
  } catch {
    // Local session is cleared either way so a shared device is signed out.
  } finally {
    Utils.removeItem("user");
    user.value = null;
    signingOut.value = false;
    menuOpen.value = false;
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="surface" flat>
    <v-spacer />
    <v-menu v-model="menuOpen" :close-on-content-click="false">
      <template #activator="{ props }">
        <v-btn icon variant="text" aria-label="User profile" v-bind="props">
          <v-icon>mdi-account-circle</v-icon>
        </v-btn>
      </template>
      <v-card min-width="320" rounded="lg">
        <v-list>
          <v-list-item>
            <v-list-item-title>{{ displayName }}</v-list-item-title>
            <div class="text-body-2 text-medium-emphasis">{{ user?.username }}</div>
            <div class="text-body-2 text-medium-emphasis text-wrap">{{ user?.email }}</div>
          </v-list-item>
        </v-list>
        <div class="px-4 pb-2">
          <v-btn color="primary" variant="elevated" class="oc-cta" @click="openEdit">
            Edit Profile
          </v-btn>
        </div>
        <v-list>
          <v-list-item :disabled="signingOut" @click="signOut">
            <v-list-item-title>Log out</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-card>
    </v-menu>
  </v-app-bar>

  <v-dialog v-model="editOpen" max-width="480">
    <v-card rounded="lg" class="pa-4">
      <v-card-title class="px-0">Edit Profile</v-card-title>
      <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
        {{ errorMessage }}
      </v-alert>
      <v-form ref="form" @submit.prevent="saveProfile">
        <v-text-field
          v-model="fName"
          label="First name"
          density="comfortable"
          rounded="lg"
          :rules="requiredName('First name')"
        />
        <v-text-field
          v-model="lName"
          label="Last name"
          density="comfortable"
          rounded="lg"
          :rules="requiredName('Last name')"
        />
        <v-text-field
          v-model="email"
          label="Email"
          type="email"
          density="comfortable"
          rounded="lg"
          :rules="emailRules"
        />
        <v-text-field
          v-model="username"
          label="Username"
          density="comfortable"
          rounded="lg"
          :rules="usernameRules"
        />
        <v-text-field
          v-model="password"
          label="New password"
          type="password"
          density="comfortable"
          rounded="lg"
          :rules="passwordRules"
        />
        <v-text-field
          v-model="confirmPassword"
          label="Confirm password"
          type="password"
          density="comfortable"
          rounded="lg"
          :rules="confirmPasswordRules"
        />
        <div class="d-flex ga-2">
          <v-btn
            type="submit"
            color="primary"
            variant="elevated"
            class="oc-cta"
            :loading="saving"
          >
            Save
          </v-btn>
          <v-btn color="secondary" variant="text" @click="cancelEdit">Cancel</v-btn>
        </div>
      </v-form>
    </v-card>
  </v-dialog>
</template>
