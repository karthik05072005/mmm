import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Expose Vite env variables safely with defaults (useful for local dev)
export const env = {
  GEMINI_API_KEY: (import.meta as any).env?.VITE_GEMINI_API_KEY,
  GOOGLE_TRANSLATE_API_KEY: (import.meta as any).env?.VITE_GOOGLE_TRANSLATE_API_KEY,
  SERPER_API_KEY: (import.meta as any).env?.VITE_SERPER_API_KEY,
  NEWS_API_KEY: (import.meta as any).env?.VITE_NEWS_API_KEY,
}