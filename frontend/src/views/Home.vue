<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";

const router = useRouter();
const user = ref(Utils.getStore("user"));
const signingOut = ref(false);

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
  <v-container class="py-10">
    <h1 class="text-h4 mb-2">Welcome, {{ user?.fName || "there" }}</h1>
    <p class="text-body-1 mb-6">You are signed in.</p>
    <v-btn
      color="secondary"
      variant="outlined"
      :loading="signingOut"
      @click="signOut"
    >
      Sign out
    </v-btn>
  </v-container>
</template>
