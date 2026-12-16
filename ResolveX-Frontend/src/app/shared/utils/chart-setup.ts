import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController, Legend, LinearScale,
  LineController, LineElement, PointElement, Tooltip,
} from 'chart.js';
import { TicketPriority, TicketStatus } from '../../models/ticket.model';

let registered = false;

// Chart.js is modular: only what is REGISTERED is included in the bundle.
// Safe to call many times.
export function registerChartComponents(): void {
  if (registered) return;
  Chart.register(
    BarController, BarElement, LineController, LineElement, PointElement,
    DoughnutController, ArcElement, CategoryScale, LinearScale, Legend, Tooltip,
  );
  Chart.defaults.font.family = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  Chart.defaults.color = 'var(--rx-text-soft)';
  registered = true;
}

// All of these have at least 3:1 contrast against white (the minimum for graphics).
export const CHART_COLORS = {
  navy: '#172554', blue: '#2563eb', green: '#16a34a', amber: '#d97706', red: '#dc2626', slate: '#64748b',
};

export const CHART_PALETTE = ['#2563eb', '#0891b2', '#0d9488', '#d97706', '#7c3aed', '#dc2626', '#64748b', '#16a34a'];

export const PRIORITY_COLORS: Record<TicketPriority, string> = {
  low: '#64748b', medium: '#2563eb', high: '#ea580c', critical: '#dc2626',
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  created: '#64748b',
  'pending-assignment': '#d97706',
  assigned: '#2563eb',
  'in-progress': '#4f46e5',
  'on-hold': '#ea580c',
  resolved: '#16a34a',
  closed: '#0f766e',
  reopened: '#dc2626',
};

// Reads a CSS variable from the page (canvas drawing cannot use CSS directly).
export function cssVar(name: string, fallback: string): string {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}