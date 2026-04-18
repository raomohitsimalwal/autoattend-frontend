import axios from "axios";
import Cookies from "js-cookie";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080",
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      Cookies.remove("token");
      Cookies.remove("user");
      window.location.href = "/";
    }
    return Promise.reject(err);
  }
);

export const apiLogin = (username: string, password: string) =>
  api.post("/api/auth/login", { username, password });

export const apiGetStudents  = () => api.get("/api/students/");
export const apiCreateStudent = (data: object) => api.post("/api/students/", data);
export const apiDeleteStudent = (id: string) => api.delete("/api/students/" + id);

export const apiRecognize = (face_descriptor: number[], class_name?: string) =>
  api.post("/api/attendance/recognize", { face_descriptor, class_name });

export const apiGetAttendance = (params?: object) =>
  api.get("/api/attendance/", { params });

export const apiGetStats = () => api.get("/api/attendance/stats/summary");

export default api;
