import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { AuthService } from './auth.service';

const URL_BASE = 'http://localhost:8080/auth';

describe('AuthService', () => {
  let servicio: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('consulta los roles con el token recién obtenido en el login', () => {
    sessionStorage.setItem('currentUser', JSON.stringify({ token: 'token-viejo' }));

    servicio.getRoles('token-nuevo').subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/roles`);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-nuevo');

    req.flush(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO']);
  });

  it('restaura la sesión usando el token guardado para /me y /roles', () => {
    sessionStorage.setItem(
      'currentUser',
      JSON.stringify({ token: 'token-guardado', rolSeleccionado: 'ROLE_ADMIN' })
    );

    servicio.inicializarSesion().subscribe();

    const me = httpMock.expectOne(`${URL_BASE}/me`);
    expect(me.request.headers.get('Authorization')).toBe('Bearer token-guardado');
    me.flush({
      fecha: '2026-10-22',
      cedula: '12754835',
      user: 'YAMILCA FLORES CONDORI',
      username: 'yam'
    });

    const roles = httpMock.expectOne(`${URL_BASE}/roles`);
    expect(roles.request.headers.get('Authorization')).toBe('Bearer token-guardado');
    roles.flush(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO']);

    expect(servicio.estaConectado()).toBeTrue();
    expect(servicio.rolSeleccionado()).toBe('ROLE_ADMIN');
  });
});
