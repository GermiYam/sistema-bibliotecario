import { Injectable } from '@angular/core';
import { AuthSession } from '../model/auth.interface';

const CLAVE_SESION = 'currentUser';

@Injectable({
  providedIn: 'root'
})
export class SesionStorageService {
  obtenerSesion(): AuthSession | null {
    const datos = sessionStorage.getItem(CLAVE_SESION);
    if (!datos) return null;

    try {
      return JSON.parse(datos) as AuthSession;
    } catch {
      this.limpiar();
      return null;
    }
  }

  guardarSesion(sesion: AuthSession): void {
    sessionStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  }

  obtenerToken(): string {
    return this.obtenerSesion()?.token ?? '';
  }

  limpiar(): void {
    sessionStorage.removeItem(CLAVE_SESION);
  }
}
