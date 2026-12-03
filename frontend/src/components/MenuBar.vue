<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const signingOut = ref(false);

const displayName = computed(() => {
  const current = user.value;

  if (!current) {
    return "";
  }

  const name = [current.fName, current.lName].filter(Boolean).join(" ").trim();
  return name || current.username || "";
});

function refreshUser() {
  user.value = Utils.getStore("user");
}

onMounted(() => {
  window.addEventListener("user-logged-in", refreshUser);
});

onUnmounted(() => {
  window.removeEventListener("user-logged-in", refreshUser);
});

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
    await router.push({ name: "login" });
  }
}
</script>

<template>
  <v-app-bar color="surface" flat>
    <span>{{ displayName }}</span>
    <v-spacer />
    <v-btn color="secondary" variant="outlined" :loading="signingOut" @click="signOut">
      Sign out
    </v-btn>
  </v-app-bar>
</template>
