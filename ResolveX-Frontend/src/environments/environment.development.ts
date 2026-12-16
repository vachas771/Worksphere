// Used by `ng serve`. The backend runs separately (ASP.NET Core).
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:5180/api',
  apiModes: { auth: 'http', assistant: 'mock', tickets: 'http' } as {
    auth: 'mock' | 'http';
    assistant: 'mock' | 'http';
    tickets: 'mock' | 'http';
  },
};