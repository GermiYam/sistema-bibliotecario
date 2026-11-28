import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { RolesService } from './roles.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/roles';

describe('RolesService', () => {
  let servicio: RolesService;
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
    servicio = TestBed.inject(RolesService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista roles con nombre, estado, página y tamaño', () => {
    servicio.listar('ADMIN', '1', 2, 15).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('nombre')).toBe('ADMIN');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('15');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 2 });
  });

  it('crea un rol con POST y el cuerpo esperado', () => {
    servicio.crear({ nombre: 'ROLE_CONSULTA' }).subscribe();

    const req = httpMock.expectOne(URL_BASE);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'ROLE_CONSULTA' });

    req.flush({ codr: 1, nombre: 'ROLE_CONSULTA', estado: 1 });
  });

  it('modifica un rol con PUT a /{codr}', () => {
    servicio.modificar(7, { nombre: 'ROLE_BIBLIOTECARIO' }).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nombre: 'ROLE_BIBLIOTECARIO' });

    req.flush({ nombre: 'ROLE_BIBLIOTECARIO' });
  });

  it('da de baja un rol con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Rol dado de baja correctamente');
  });

  it('habilita un rol con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Rol habilitado correctamente');
  });
});
