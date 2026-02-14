import { BASE_URL } from "../api/api";

const getApiOrigin = () => {
  try {
    return new URL(BASE_URL).origin;
  } catch {
    return BASE_URL.replace(/\/api\/v1\/?$/, "").replace(/\/+$/, "");
  }
};

const API_ORIGIN = getApiOrigin();

export const toImageUri = (value?: string | null): string | undefined => {
  if (!value || typeof value !== "string") return undefined;

  const trimmed = value.trim().replace(/\\/g, "/");
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;

  const path = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${API_ORIGIN}${path}`;
};
