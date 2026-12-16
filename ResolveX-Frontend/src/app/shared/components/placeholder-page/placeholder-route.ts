import { Route } from '@angular/router';

// A FACTORY function: builds one placeholder route so the route files stay short.
// Later phases replace a call to this with a real { path, loadComponent } route.
export function placeholderRoute(
  path: string,
  heading: string,
  icon: string,
  options: { phase?: number; description?: string } = {}, // default parameter (ES6)
): Route {
  return {
    path,
    title: `${heading} | ResolveX`, // browser tab title, announced by screen readers
    loadComponent: () => import('./placeholder-page').then((m) => m.PlaceholderPage),
    data: { heading, icon, phase: options.phase, description: options.description },
  };
}