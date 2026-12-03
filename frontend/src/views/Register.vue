<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import authServices from "../services/authServices.js";
import Utils from "../config/utils.js";
import { emailRules } from "../config/validation.js";

const router = useRouter();
const form = ref(null);
const fName = ref("");
const lName = ref("");
const email = ref("");
const username = ref("");
const password = ref("");
const confirmPassword = ref("");
const errorMessage = ref("");
const loading = ref(false);

const requiredName = (label) => [(value) => !!value?.trim() || `${label} is required.`];
const usernameRules = [(value) => !!value?.trim() || "Username is required."];
const passwordRules = [
  (value) => !!value || "Password is required.",
  (value) => (value || "").length >= 8 || "Password must be at least 8 characters.",
];
const confirmPasswordRules = [
  (value) => !!value || "Password is required.",
  (value) => value === password.value || "Passwords do not match.",
];

async function submit() {
  errorMessage.value = "";
  const { valid } = await form.value.validate();

  if (!valid) {
    return;
  }

  loading.value = true;

  try {
    const response = await authServices.registerUser({
      fName: fName.value.trim(),
      lName: lName.value.trim(),
      email: email.value.trim(),
      username: username.value.trim(),
      password: password.value,
    });
    Utils.setStore("user", response.data);
    window.dispatchEvent(new CustomEvent("user-logged-in"));
    await router.push({ name: "home" });
  } catch (error) {
    errorMessage.value = error.response?.data?.message || "Registration could not be completed.";
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <v-container class="fill-height" fluid>
    <v-row align="center" justify="center">
      <v-col cols="12" sm="8" md="5">
        <v-card rounded="lg" class="pa-8">
          <h1 class="text-h4 mb-6">Create account</h1>
          <v-alert v-if="errorMessage" type="error" density="compact" class="mb-4">
            {{ errorMessage }}
          </v-alert>
          <v-form ref="form" @submit.prevent="submit">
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
              label="Password"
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
            <v-btn
              type="submit"
              color="primary"
              variant="elevated"
              class="oc-cta"
              :loading="loading"
              block
            >
              Create account
            </v-btn>
          </v-form>
          <v-btn
            class="mt-4"
            color="secondary"
            variant="text"
            block
            @click="router.push({ name: 'login' })"
          >
            Sign in
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>
