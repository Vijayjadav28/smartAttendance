import axios from "axios";

// Single place that knows where the backend lives.
export const SERVER_URL = "http://localhost:5000";

// One axios instance shared by the whole app so every request
// automatically points at the API and carries the login token.
const api = axios.create({
  baseURL: `${SERVER_URL}/api`,
});

// Attach the saved JWT to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the server says our token is invalid, log out and go to the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

// Build a full URL for an uploaded student photo (or a placeholder if none).
export const photoUrl = (photo) =>
  photo ? `${SERVER_URL}/${photo.replace(/\\/g, "/")}` : "";

export default api;
