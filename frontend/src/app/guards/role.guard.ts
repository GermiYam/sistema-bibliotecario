import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard = (rolesPermitidos: readonly string[]): CanActivateFn => {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.estaConectado() && rolesPermitidos.includes(authService.rolSeleccionado())) {
      return true;
    }

    return router.parseUrl(
      authService.estaConectado() && authService.rolesActivos().length === 0
        ? '/busqueda'
        : '/'
    );
  };
};
