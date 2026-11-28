import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { FotoService } from './foto.service';

const TOKEN = 'token-de-prueba';
const URL_FOTO = 'http://localhost:8080/api/personas/foto';

describe('FotoService', () => {
  let servicio: FotoService;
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
    servicio = TestBed.inject(FotoService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  const peticionFoto = () =>
    httpMock.expectOne(req => req.url.startsWith(URL_FOTO));

  describe('actualizar', () => {
    it('envía el Bearer y el archivo en el campo "foto" a /foto (el back identifica por token)', () => {
      const archivo = new File(['contenido'], 'foto.png', { type: 'image/png' });
      servicio.actualizar(archivo).subscribe();

      const req = httpMock.expectOne(URL_FOTO);

      expect(req.request.method).toBe('PUT');
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
      expect(req.request.headers.has('Content-Type')).toBe(false);
      expect(req.request.body instanceof FormData).toBeTrue();
      expect((req.request.body as FormData).get('foto')).toBe(archivo);

      req.flush('');
    });

    it('resuelve cuando el backend responde 200 con un cuerpo que no es JSON', () => {
      const archivo = new File(['contenido'], 'foto.png', { type: 'image/png' });
      let completada = false;
      let error: unknown = null;

      servicio.actualizar(archivo).subscribe({
        next: () => (completada = true),
        error: err => (error = err)
      });

      httpMock.expectOne(URL_FOTO).flush('OK', { status: 200, statusText: 'OK' });

      expect(completada).toBeTrue();
      expect(error).toBeNull();
    });

    it('propaga los errores reales del backend', () => {
      const archivo = new File(['contenido'], 'foto.png', { type: 'image/png' });
      let status = 0;

      servicio.actualizar(archivo).subscribe({
        error: err => (status = err.status)
      });

      httpMock.expectOne(URL_FOTO).flush('demasiado grande', {
        status: 413,
        statusText: 'Payload Too Large'
      });

      expect(status).toBe(413);
    });
  });

  describe('cargar', () => {
    it('muestra la imagen y agrega el parámetro de cache-busting', () => {
      servicio.cargar().subscribe();

      const req = peticionFoto();

      expect(req.request.method).toBe('GET');
      expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
      expect(req.request.urlWithParams).toMatch(/\?v=\d+$/);

      req.flush(new Blob(['imagen'], { type: 'image/png' }), {
        status: 200,
        statusText: 'OK'
      });

      expect(servicio.fotoUrl().startsWith('blob:')).toBeTrue();
    });

    it('usa el default local si la foto no existe (404)', () => {
      servicio.cargar().subscribe();

      peticionFoto().flush(new Blob(['no encontrado'], { type: 'text/plain' }), {
        status: 404,
        statusText: 'Not Found'
      });

      expect(servicio.fotoUrl()).toBe(servicio.FOTO_DEFAULT);
    });

    it('usa el default local si la respuesta 200 no es una imagen', () => {
      servicio.cargar().subscribe();

      peticionFoto().flush(
        new Blob(['{"mensaje":"Sin foto"}'], { type: 'application/json' }),
        { status: 200, statusText: 'OK' }
      );

      expect(servicio.fotoUrl()).toBe(servicio.FOTO_DEFAULT);
    });

    it('ignora la respuesta de una petición anterior', () => {
      servicio.cargar().subscribe();
      const primera = peticionFoto();

      servicio.cargar().subscribe();
      const segunda = peticionFoto();

      segunda.flush(new Blob(['nueva'], { type: 'image/png' }), {
        status: 200,
        statusText: 'OK'
      });
      const urlNueva = servicio.fotoUrl();

      primera.flush(new Blob(['vieja'], { type: 'image/png' }), {
        status: 200,
        statusText: 'OK'
      });

      expect(servicio.fotoUrl()).toBe(urlNueva);
    });

    it('vuelve al default local al restablecer', () => {
      servicio.cargar().subscribe();
      peticionFoto().flush(new Blob(['imagen'], { type: 'image/png' }), {
        status: 200,
        statusText: 'OK'
      });

      servicio.restablecer();

      expect(servicio.fotoUrl()).toBe(servicio.FOTO_DEFAULT);
    });
  });
});
