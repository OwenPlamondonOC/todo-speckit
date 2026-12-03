import apiClient from "./services.js";

export default {
  registerUser(payload) {
    return apiClient.post("register", payload);
  },

  loginUser(payload) {
    return apiClient.post("login", payload);
  },

  logoutUser() {
    return apiClient.post("logout");
  },
};
