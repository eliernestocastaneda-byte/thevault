import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds === 0) return "0:00";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function formatRuntime(minutes: number): string {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatYear(value: number | string | undefined | null): string {
  if (!value) return "";
  if (typeof value === "number") return value.toString();
  return new Date(value).getFullYear().toString();
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function getProgressPercent(position: number, duration: number): number {
  if (!duration || duration === 0) return 0;
  return Math.min(100, Math.round((position / duration) * 100));
}

export function generateId(): string {
  return crypto.randomUUID();
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Returns a category-based placeholder color for cards without thumbnails */
export function categoryColor(category: string): string {
  const map: Record<string, string> = {
    Family: "#1a2a1a",
    Church: "#1a1a2a",
    Events: "#2a1a1a",
    Creative: "#2a2a1a",
    Travel: "#1a2a2a",
    Uncategorized: "#1a1a1a",
  };
  return map[category] ?? "#1a1a1a";
}

/** Category emoji for cards without thumbnails */
export function categoryEmoji(category: string): string {
  const map: Record<string, string> = {
    Family: "👨‍👩‍👧",
    Church: "🙏",
    Events: "🎉",
    Creative: "🎬",
    Travel: "✈️",
    Uncategorized: "📁",
  };
  return map[category] ?? "📁";
}
