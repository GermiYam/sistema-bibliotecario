import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginRequest, LoginResponse, SesionMovil } from './auth.models';

const CLAVE_SESION = 'biblioteca-movil-sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly urlApi = `${environment.apiUrl}/auth`;
  readonly sesion = signal<SesionMovil | null>(this.leerSesion());

  constructor(private readonly http: HttpClient) {}

  iniciarSesion(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.urlApi}/login`, request);
  }

  guardarSesion(respuesta: LoginResponse): void {
    const sesion: SesionMovil = {
      username: respuesta.username,
      nombre: respuesta.user,
      cedula: respuesta.cedula,
      token: respuesta.token
    };
    localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
    this.sesion.set(sesion);
  }

  obtenerToken(): string {
    return this.sesion()?.token ?? '';
  }

  estaAutenticado(): boolean {
    return Boolean(this.obtenerToken());
  }

  cerrarSesion(): void {
    localStorage.removeItem(CLAVE_SESION);
    this.sesion.set(null);
  }

  private leerSesion(): SesionMovil | null {
    try {
      const guardado = localStorage.getItem(CLAVE_SESION);
      if (!guardado) return null;
      const sesion = JSON.parse(guardado) as SesionMovil;
      return sesion.token && sesion.username ? sesion : null;
    } catch {
      localStorage.removeItem(CLAVE_SESION);
      return null;
    }
  }
}
