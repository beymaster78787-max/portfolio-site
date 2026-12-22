import { AvailabilityStatus, InquiryStatus } from "./types";

export function formatCurrency(amount: number): string {
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} L`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-IN");
}

export function statusLabel(status: AvailabilityStatus): string {
  switch (status) {
    case "available":
      return "Available";
    case "reserved":
      return "Reserved";
    case "sold":
      return "Sold";
  }
}

export function statusColorClasses(status: AvailabilityStatus): string {
  switch (status) {
    case "available":
      return "bg-emerald-500/15 text-emerald-700 border-emerald-500/35";
    case "reserved":
      return "bg-amber-500/15 text-amber-700 border-amber-500/35";
    case "sold":
      return "bg-rose-500/15 text-rose-700 border-rose-500/35";
  }
}

export function statusDotColor(status: AvailabilityStatus): string {
  switch (status) {
    case "available":
      return "bg-emerald-500";
    case "reserved":
      return "bg-amber-500";
    case "sold":
      return "bg-rose-500";
  }
}

export function inquiryStatusBadge(status: InquiryStatus): string {
  switch (status) {
    case "new":
      return "bg-sky-500/15 text-sky-700 border-sky-500/30";
    case "in_progress":
      return "bg-amber-500/15 text-amber-700 border-amber-500/30";
    case "follow_up":
      return "bg-purple-500/15 text-purple-700 border-purple-500/30";
    case "resolved":
      return "bg-emerald-500/15 text-emerald-700 border-emerald-500/30";
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
