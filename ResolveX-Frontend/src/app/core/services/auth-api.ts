import { Observable } from 'rxjs';
import { AuthSession, LoginRequest, RegisterRequest, User } from '../../models/user.model';


// Abstract contract only. It must not import any implementation, otherwise
// mock-auth-api.ts <-> auth-api.ts becomes a circular import.
// The implementation is chosen with a provider in app.config.ts (and in tests).
export abstract class AuthApi {
  abstract login(request: LoginRequest): Observable<AuthSession>;
  abstract register(request: RegisterRequest): Observable<User>;
  abstract requestPasswordReset(email: string): Observable<void>;
  abstract resetPassword(request: { email: string; token: string; newPassword: string }): Observable<void>;
}