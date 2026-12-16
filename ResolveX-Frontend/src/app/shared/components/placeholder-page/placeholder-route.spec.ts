import { placeholderRoute } from './placeholder-route';

describe('placeholderRoute', () => {
  it('builds a route with a title and data', () => {
    const route = placeholderRoute('tickets', 'My Tickets', 'bi-ticket-perforated', { phase: 6 });

    expect(route.path).toBe('tickets');
    expect(route.title).toBe('My Tickets | ResolveX');
    expect(route.data?.['heading']).toBe('My Tickets');
    expect(route.data?.['phase']).toBe(6);
    expect(typeof route.loadComponent).toBe('function');
  });
});