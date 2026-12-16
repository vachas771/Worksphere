// Used by production builds. A relative URL means "the same server that served the app".
// NEVER put secrets here: everything in this file is downloaded by every visitor.
export const environment = {
  production: true,
  apiBaseUrl: '/api',
  apiModes: { auth: 'http', assistant: 'mock', tickets: 'http' } as {
    auth: 'mock' | 'http';
    assistant: 'mock' | 'http';
    tickets: 'mock' | 'http';
  },
};