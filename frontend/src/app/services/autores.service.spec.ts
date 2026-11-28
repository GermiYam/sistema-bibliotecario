import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { AutoresService } from './autores.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/autores';

describe('AutoresService', () => {
  let servicio: AutoresService;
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
    servicio = TestBed.inject(AutoresService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista autores con nombre, estado, página y tamaño', () => {
    servicio.listar('Cervantes', '1', 2, 10).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('nombre')).toBe('Cervantes');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 2 });
  });

  it('obtiene el detalle de un autor', () => {
    servicio.obtener(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('GET');

    req.flush({ nombre: 'Miguel', ap: 'Cervantes', am: 'Saavedra', genero: 'M' });
  });

  it('crea un autor con POST y el cuerpo esperado', () => {
    servicio.crear({
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: 'Saavedra',
      genero: 'M'
    }).subscribe();

    const req = httpMock.expectOne(URL_BASE);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: 'Saavedra',
      genero: 'M'
    });

    req.flush({
      coda: 1,
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: 'Saavedra',
      genero: 'M',
      estado: 1
    });
  });

  it('modifica un autor con PUT a /{coda}', () => {
    servicio.modificar(7, {
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: null,
      genero: 'M'
    }).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: null,
      genero: 'M'
    });

    req.flush({ nombre: 'Miguel', ap: 'Cervantes', am: null, genero: 'M' });
  });

  it('da de baja un autor con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Autor dado de baja correctamente');
  });

  it('habilita un autor con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Autor habilitado correctamente');
  });
});
