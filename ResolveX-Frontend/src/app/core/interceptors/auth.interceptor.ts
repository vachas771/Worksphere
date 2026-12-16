import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../api/api-config';
import { AuthService } from '../services/auth.service';

// True only for requests to OUR API. A request to anyone else must never carry our token.
const isOwnApi = (url: string, base: string): boolean => url === base || url.startsWith(base + '/');

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const ownApi = isOwnApi(req.url, inject(API_BASE_URL));

  // Requests are IMMUTABLE, so we clone it with the extra header.
  const token = auth.token;
  const request = ownApi && token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(request).pipe(
    catchError((error: unknown) => {
      // 401 = "your token is missing, invalid or expired". We only react if we THOUGHT we were signed in.
      // (A 403 is deliberately left to each page: it may want to show its own message.)
      if (ownApi && error instanceof HttpErrorResponse && error.status === 401 && auth.isAuthenticated()) {
        auth.expireSession();
      }
      return throwError(() => error); // always pass the error on, so the caller still sees it
    }),
  );
};