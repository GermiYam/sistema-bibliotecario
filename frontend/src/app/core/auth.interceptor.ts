import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SesionStorageService } from '../services/sesion-storage.service';

const RUTA_LOGIN = '/auth/login';

export const authInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const sesionStorage = inject(SesionStorageService);
  const authService = inject(AuthService);
  const router = inject(Router);

  const token = sesionStorage.obtenerToken();
  const peticionAutenticada =
    token && !peticion.headers.has('Authorization')
      ? peticion.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : peticion;

  return siguiente(peticionAutenticada).pipe(
    catchError((error: HttpErrorResponse) => {
      const esLogin = peticion.url.includes(RUTA_LOGIN);

      if (error.status === 401 && !esLogin) {
        authService.logout();
        void router.navigate(['/']).catch(() => undefined);
      }

      return throwError(() => error);
    })
  );
};
