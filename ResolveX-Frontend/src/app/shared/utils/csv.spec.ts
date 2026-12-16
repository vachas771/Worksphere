import { AnalyticsRow } from '../../models/analytics.model';
import { csvCell, toCsv, ticketsToCsv } from './csv';

describe('csv', () => {
  describe('csvCell', () => {
    it('leaves plain values alone and writes null as empty', () => {
      expect(csvCell('Hardware')).toBe('Hardware');
      expect(csvCell(12.5)).toBe('12.5');
      expect(csvCell(null)).toBe('');
      expect(csvCell(undefined)).toBe('');
    });

    it('quotes commas and line breaks, and doubles quotes', () => {
      expect(csvCell('a,b')).toBe('"a,b"');
      expect(csvCell('say "hi"')).toBe('"say ""hi"""');
      expect(csvCell('two\nlines')).toBe('"two\nlines"');
    });

    it('defuses spreadsheet formulas', () => {
      expect(csvCell('=1+1')).toBe("'=1+1");
      expect(csvCell('@SUM(A1)')).toBe("'@SUM(A1)");
      expect(csvCell('=A1,B1')).toBe('"\'=A1,B1"');
    });

    it('does not touch negative NUMBERS', () => {
      expect(csvCell(-5)).toBe('-5');
    });
  });

  it('joins a header and records with CRLF', () => {
    expect(toCsv(['A', 'B'], [[1, 'x'], [2, 'y,z']])).toBe('A,B\r\n1,x\r\n2,"y,z"');
    expect(toCsv(['A'], [])).toBe('A');
  });

  it('turns ticket rows into readable lines', () => {
    const row: AnalyticsRow = {
      team: 'it', categoryName: 'Hardware',
      ticket: {
        id: 'TKT-1', title: 'Screen, flickers', description: 'd', categoryId: 1, department: 'Information Technology',
        priority: 'high', status: 'resolved', requesterId: 1, assignedAgent: 'Priya Nair',
        createdAt: '2026-01-10T09:00:00.000Z', updatedAt: '2026-01-10T15:00:00.000Z',
      },
    };
    const lines = ticketsToCsv([row]).split('\r\n');
    expect(lines[0]).toBe('ID,Title,Team,Category,Department,Priority,Status,Created,Last update,Hours to resolve,Assigned to');
    expect(lines[1]).toBe(
      'TKT-1,"Screen, flickers",IT Support,Hardware,Information Technology,High,Resolved,2026-01-10T09:00:00.000Z,2026-01-10T15:00:00.000Z,6,Priya Nair',
    );
  });
});