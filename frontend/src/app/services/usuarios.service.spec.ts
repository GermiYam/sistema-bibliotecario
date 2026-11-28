import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { UsuariosService } from './usuarios.service';

const TOKEN = 'token-de-prueba';
const CODPER = 5;
const URL_BASE = `http://localhost:8080/api/personas/${CODPER}`;

describe('UsuariosService', () => {
  let servicio: UsuariosService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.setItem('currentUser', JSON.stringify({ token: TOKEN }));

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    });

    httpMock = TestBed.inject(HttpTestingController);
    servicio = TestBed.inject(UsuariosService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  describe('asignar', () => {
    it('POST a /{codper}/usuario con login, password y Bearer', () => {
      servicio.asignar(CODPER, 'juanp', 'clave123').subscribe();

      const req = httpMock.expectOne(`${URL_BASE}/usuario`);

      expect(req.request.method).toBe('POST');
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
      expect(req.request.body).toEqual({ login: 'juanp', password: 'clave123' });

      req.flush('Usuario asignado correctamente');
    });

    it('propaga el error cuando el login ya está registrado', () => {
      let mensaje = '';

      servicio.asignar(CODPER, 'juanp', 'clave123').subscribe({
        error: err => (mensaje = err.error)
      });

      httpMock.expectOne(`${URL_BASE}/usuario`).flush('El nombre de usuario ya está registrado', {
        status: 400,
        statusText: 'Bad Request'
      });

      expect(mensaje).toBe('El nombre de usuario ya está registrado');
    });
  });

  describe('modificarPassword', () => {
    it('PUT a /{codper}/usuario/password solo con password y Bearer', () => {
      servicio.modificarPassword(CODPER, 'nueva123').subscribe();

      const req = httpMock.expectOne(`${URL_BASE}/usuario/password`);

      expect(req.request.method).toBe('PUT');
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
      expect(req.request.body).toEqual({ password: 'nueva123' });

      req.flush('Contraseña modificada correctamente');
    });

    it('propaga el error cuando la persona no tiene usuario', () => {
      let status = 0;

      servicio.modificarPassword(CODPER, 'nueva123').subscribe({
        error: err => (status = err.status)
      });

      httpMock.expectOne(`${URL_BASE}/usuario/password`).flush('La persona no tiene usuario', {
        status: 400,
        statusText: 'Bad Request'
      });

      expect(status).toBe(400);
    });
  });
});
