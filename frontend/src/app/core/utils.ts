import { HttpErrorResponse } from '@angular/common/http';
import type { OrderStatus, UserRole, UserStatus } from './models';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function extractErrorMessage(err: unknown, fallback = 'Request failed'): string {
  if (err instanceof HttpErrorResponse) {
    const data = err.error as { message?: string; details?: Record<string, string[]> } | null;
    if (data?.details) {
      const first = Object.entries(data.details).find(([, msgs]) => msgs?.length);
      if (first) return `${first[0]}: ${first[1][0]}`;
    }
    if (data?.message) return data.message;
  }
  return err instanceof Error ? err.message : fallback;
}

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  approved: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  shipped: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300',
  delivered: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  cancelled: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

export const USER_STATUS_STYLES: Record<UserStatus, string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Admin',
  distributor: 'Distributor',
  dealer: 'Dealer',
};

export const ROLE_STYLES: Record<UserRole, string> = {
  admin: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300',
  distributor: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
  dealer: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
};

export const ORDER_STATUS_HEX: Record<OrderStatus, string> = {
  pending: '#e7b97f',
  approved: '#a75a38',
  shipped: '#762c0a',
  delivered: '#4f1904',
  cancelled: '#8f3f1d',
};
