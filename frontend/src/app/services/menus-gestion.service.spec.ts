import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { MenusGestionService } from './menus-gestion.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/menus';

describe('MenusGestionService', () => {
  let servicio: MenusGestionService;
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
    servicio = TestBed.inject(MenusGestionService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista menús con nombre, estado, página y tamaño', () => {
    servicio.listar('Seguridad', '1', 2, 10).subscribe();

    const req = httpMock.expectOne(request => request.url === `${URL_BASE}/gestion`);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('nombre')).toBe('Seguridad');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 2 });
  });

  it('crea un menú con POST y el cuerpo esperado', () => {
    servicio.crear({ nombre: 'Novedades' }).subscribe();

    const req = httpMock.expectOne(URL_BASE);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Novedades' });

    req.flush({ codm: 5, nombre: 'Novedades', estado: 1 });
  });

  it('modifica un menú con PUT a /{codm}', () => {
    servicio.modificar(7, { nombre: 'Novedades' }).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nombre: 'Novedades' });

    req.flush({ nombre: 'Novedades' });
  });

  it('da de baja un menú con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Menú dado de baja correctamente');
  });

  it('habilita un menú con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Menú habilitado correctamente');
  });
});
