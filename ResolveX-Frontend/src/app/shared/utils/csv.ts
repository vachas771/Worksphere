import { TEAM_LABELS } from '../../models/admin.model';
import { AnalyticsRow } from '../../models/analytics.model';
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from '../../models/ticket.model';
import { resolutionHours } from './analytics';

export type CsvValue = string | number | null | undefined;

// One cell. Quotes a value that contains a comma, quote or line break (and
// doubles any quote inside it). TEXT that starts with = + - @ tab or return
// would be run as a FORMULA by Excel, so it gets a leading apostrophe.
export function csvCell(value: CsvValue): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(header: string[], records: CsvValue[][]): string {
  return [header, ...records].map((line) => line.map(csvCell).join(',')).join('\r\n');
}

const TICKET_HEADER = [
  'ID', 'Title', 'Team', 'Category', 'Department', 'Priority', 'Status', 'Created', 'Last update', 'Hours to resolve', 'Assigned to',
];

export function ticketsToCsv(rows: AnalyticsRow[]): string {
  return toCsv(
    TICKET_HEADER,
    rows.map(({ ticket, team, categoryName }) => {
      const hours = resolutionHours(ticket);
      return [
        ticket.id, ticket.title, TEAM_LABELS[team], categoryName, ticket.department,
        TICKET_PRIORITY_LABELS[ticket.priority], TICKET_STATUS_LABELS[ticket.status],
        ticket.createdAt, ticket.updatedAt, hours === null ? '' : Math.round(hours * 10) / 10, ticket.assignedAgent ?? '',
      ];
    }),
  );
}