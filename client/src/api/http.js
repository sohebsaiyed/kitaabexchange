import axios from "axios";

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  withCredentials: true
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("kx_token");
  if (token && !token.startsWith("demo.")) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && localStorage.getItem("kx_token")) {
      window.dispatchEvent(new CustomEvent("kx:unauthorised"));
    }
    const message =
      error.response?.data?.error ||
      (error.code === "ERR_NETWORK" ? "Cannot reach the server. Is the API running?" : "Something went wrong");
    return Promise.reject(Object.assign(new Error(message), { details: error.response?.data?.details, status }));
  }
);
