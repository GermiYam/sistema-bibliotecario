import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, shareReplay, switchMap, timeout } from 'rxjs';
import {
  AuthMeResponse,
  AuthResponse,
  AuthSession,
  LoginRequest
} from '../model/auth.interface';
import { environment } from '../../environments/environment';
import { SesionStorageService } from './sesion-storage.service';

const TIEMPO_MAXIMO_RESTAURACION = 5000;

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly sesionStorage = inject(SesionStorageService);

  // URL del Backend Spring Boot
  private readonly urlApi = `${environment.apiUrl}/auth`;

  private inicializacion$: Observable<void> | null = null;

  // Si no hay sesión, debe decir Invitado
  usuarioActual = signal<string>('Invitado');
  cedulaActual = signal<string>('');

  // Fecha Literal
  fechaLiteral = signal<string>(this.obtenerFechaLiteral());

  // Lista de Roles
  rolesActivos = signal<string[]>([]);
  rolSeleccionado = signal<string>('');

  // Estado de conexión
  estaConectado = signal<boolean>(false);

  getLogin(username: string, password: string): Observable<AuthResponse> {
    const body: LoginRequest = { username, password };
    return this.http.post<AuthResponse>(`${this.urlApi}/login`, body);
  }

  getRoles(token: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.urlApi}/roles`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }

  getMe(): Observable<AuthMeResponse> {
    return this.http.get<AuthMeResponse>(`${this.urlApi}/me`);
  }

  getToken(): string {
    return this.sesionStorage.obtenerToken();
  }

  /**
   * Restaura la sesión guardada una sola vez. Se ejecuta al arrancar la
   * aplicación para que los guards encuentren el estado real del usuario.
   */
  inicializarSesion(): Observable<void> {
    if (this.inicializacion$) return this.inicializacion$;

    const token = this.getToken();
    if (!token) {
      this.inicializacion$ = of(void 0);
      return this.inicializacion$;
    }

    const rolGuardado = this.sesionStorage.obtenerSesion()?.rolSeleccionado ?? '';

    this.inicializacion$ = this.getMe().pipe(
      switchMap(datosUsuario =>
        this.getRoles(token).pipe(map(roles => ({ datosUsuario, roles })))
      ),
      map(({ datosUsuario, roles }) => {
        this.establecerSesion(datosUsuario, token, roles, rolGuardado);
      }),
      timeout(TIEMPO_MAXIMO_RESTAURACION),
      catchError(() => {
        this.logout();
        return of(void 0);
      }),
      shareReplay(1)
    );

    return this.inicializacion$;
  }

  seleccionarRol(rol: string): void {
    const sesion = this.sesionStorage.obtenerSesion();
    if (!sesion || !sesion.roles.includes(rol)) return;

    this.sesionStorage.guardarSesion({ ...sesion, rolSeleccionado: rol });
    this.rolSeleccionado.set(rol);
  }

  establecerSesion(
    datos: AuthResponse | AuthMeResponse,
    token: string,
    roles: string[],
    rolGuardado = ''
  ): void {
    const rolSeleccionado = roles.includes(rolGuardado) ? rolGuardado : roles[0] ?? '';
    const sesion: AuthSession = {
      fecha: datos.fecha,
      cedula: datos.cedula,
      user: datos.user,
      username: datos.username,
      token,
      roles,
      rolSeleccionado
    };

    this.sesionStorage.guardarSesion(sesion);
    this.usuarioActual.set(sesion.user);
    this.cedulaActual.set(sesion.cedula);
    this.estaConectado.set(true);
    this.rolesActivos.set(sesion.roles);
    this.rolSeleccionado.set(sesion.rolSeleccionado);
    this.fechaLiteral.set(this.convertirFechaLiteral(sesion.fecha));
  }

  // Cerrar sesión
  logout(): void {
    this.sesionStorage.limpiar();
    this.usuarioActual.set('Invitado');
    this.cedulaActual.set('');
    this.estaConectado.set(false);
    this.rolesActivos.set([]);
    this.rolSeleccionado.set('');
  }

  convertirFechaLiteral(fecha: string): string {
    const [año, mes, dia] = fecha.split('-').map(Number);
    const fechaConvertida = new Date(año, mes - 1, dia);

    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };

    const fechaLiteral = fechaConvertida.toLocaleDateString('es-ES', opciones);

    return fechaLiteral.charAt(0).toUpperCase() + fechaLiteral.slice(1);
  }

  // Genera la fecha literal en español
  private obtenerFechaLiteral(): string {
    const opciones: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    const fecha = new Date().toLocaleDateString('es-ES', opciones);
    return fecha.charAt(0).toUpperCase() + fecha.slice(1);
  }
}
