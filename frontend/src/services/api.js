import axios from "axios";


const API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL.replace(/\/$/, "")}/api`
  : "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";

    if (status === 401 && !requestUrl.includes("/auth/login")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }

    return Promise.reject(error);
  }
);

export function getStoredUser() {
  try {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAuthStorage() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

/* =========================
   DASHBOARD
========================= */

export const dashboardApi = {
  get: () =>
    api.get("/dashboard"),

  getReports: () =>
    api.get("/dashboard/reports"),

  getStaff: () =>
    api.get("/dashboard/staff")
};

/* =========================
   CUSTOMERS
========================= */

export const customersApi = {
  getAll: () =>
    api.get("/customers"),

  create: (data) =>
    api.post("/customers", data),

  update: (id, data) =>
    api.put(`/customers/${id}`, data)
};

/* =========================
   PRODUCTS
========================= */

export const productsApi = {
  getAll: () =>
    api.get("/products"),

  create: (data) =>
    api.post("/products", data),

  update: (id, data) =>
    api.put(`/products/${id}`, data),

  delete: (id) =>
    api.delete(`/products/${id}`)
};

/* =========================
   ORDERS
========================= */

export const ordersApi = {
  getAll: () =>
    api.get("/orders"),

  getOne: (id) =>
    api.get(`/orders/${id}`),

  get: (id) =>
    api.get(`/orders/${id}`),

  create: (data) =>
    api.post("/orders", data),

  updateStatus: (id, status) =>
    api.put(`/orders/${id}/status`, {
      status: status.toUpperCase(),
    }),
};

/* =========================
   DELIVERIES
========================= */

export const deliveriesApi = {
  getAll: () =>
    api.get("/deliveries"),

  create: (data) =>
    api.post("/deliveries", data),

  update: (id, data) =>
    api.put(`/deliveries/${id}`, data)
};

/* =========================
   AUTH & USERS
========================= */

export const loginUser = async (username, password) => {
  try {
    const response = await api.post("/auth/login", { username, password });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Login failed");
  }
};

export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export const createStaffUser = async (staffData) => {
  try {
    const response = await api.post("/auth/staff", staffData);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to create staff"
    );
  }
};

export const getUsers = async () => {
  try {
    const response = await api.get("/auth/users");
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to fetch users"
    );
  }
};

export const deactivateStaffUser = async (id) => {
  try {
    const response = await api.patch(`/auth/staff/${id}/deactivate`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to deactivate staff"
    );
  }
};

export const activateStaffUser = async (id) => {
  try {
    const response = await api.patch(`/auth/staff/${id}/activate`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to activate staff"
    );
  }
};

export default api;
