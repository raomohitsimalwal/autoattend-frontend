import Cookies from "js-cookie";
import { User } from "@/types";

const OPTS = { expires: 1, sameSite: "strict" as const };

export function saveSession(token: string, user: User) {
  Cookies.set("token", token, OPTS);
  Cookies.set("user", JSON.stringify(user), OPTS);
}

export function clearSession() {
  Cookies.remove("token");
  Cookies.remove("user");
}

export function getToken(): string | undefined {
  return Cookies.get("token");
}

export function getUser(): User | null {
  try {
    const raw = Cookies.get("user");
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  return !!getToken();
}
