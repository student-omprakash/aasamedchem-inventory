import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "pending":
      return "text-yellow-400 bg-yellow-400/10 border-yellow-400/20";
    case "approved":
      return "text-green-400 bg-green-400/10 border-green-400/20";
    case "rejected":
      return "text-red-400 bg-red-400/10 border-red-400/20";
    case "fulfilled":
      return "text-blue-400 bg-blue-400/10 border-blue-400/20";
    default:
      return "text-gray-400 bg-gray-400/10 border-gray-400/20";
  }
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
