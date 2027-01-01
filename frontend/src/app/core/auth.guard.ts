import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';
import type { UserRole } from './models';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.init();
  return auth.user() ? true : router.createUrlTree(['/login']);
};

export function roleGuard(allowed: UserRole[]): CanActivateFn {
  return async () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.init();
    const user = auth.user();
    if (!user) return router.createUrlTree(['/login']);
    return allowed.includes(user.role) ? true : router.createUrlTree(['/dashboard']);
  };
}
