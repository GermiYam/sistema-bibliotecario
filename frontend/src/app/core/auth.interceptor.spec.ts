import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

const TOKEN = 'token-de-prueba';
const URL_API = 'http://localhost:8080/api/personas';
const URL_LOGIN = 'http://localhost:8080/auth/login';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  const guardarSesion = () =>
    sessionStorage.setItem('currentUser', JSON.stringify({ token: TOKEN }));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('agrega el Bearer cuando hay una sesión guardada', () => {
    guardarSesion();
    http.get(URL_API).subscribe();

    const req = httpMock.expectOne(URL_API);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    req.flush({});
  });

  it('no agrega el Bearer cuando no hay sesión', () => {
    http.get(URL_API).subscribe();

    const req = httpMock.expectOne(URL_API);
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('respeta un Authorization que ya viene en la petición', () => {
    guardarSesion();

    http
      .get(URL_API, { headers: { Authorization: 'Bearer token-explicito' } })
      .subscribe();

    const req = httpMock.expectOne(URL_API);
    expect(req.request.headers.get('Authorization')).toBe('Bearer token-explicito');
    req.flush({});
  });

  it('cierra la sesión cuando el backend responde 401', () => {
    guardarSesion();
    authService.estaConectado.set(true);

    http.get(URL_API).subscribe({ error: () => undefined });
    httpMock.expectOne(URL_API).flush('no autorizado', {
      status: 401,
      statusText: 'Unauthorized'
    });

    expect(sessionStorage.getItem('currentUser')).toBeNull();
    expect(authService.estaConectado()).toBeFalse();
  });

  it('no cierra la sesión cuando el 401 proviene del login', () => {
    guardarSesion();
    authService.estaConectado.set(true);

    http.post(URL_LOGIN, {}).subscribe({ error: () => undefined });
    httpMock.expectOne(URL_LOGIN).flush('credenciales inválidas', {
      status: 401,
      statusText: 'Unauthorized'
    });

    expect(sessionStorage.getItem('currentUser')).not.toBeNull();
    expect(authService.estaConectado()).toBeTrue();
  });
});
