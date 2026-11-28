import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { TiposService } from './tipos.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/tipos';

describe('TiposService', () => {
  let servicio: TiposService;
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
    servicio = TestBed.inject(TiposService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista las opciones activas de tipos', () => {
    servicio.listarOpciones().subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/opciones`);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);

    req.flush([{ codtipo: 1, nombre: 'Libro', estado: 1, sw: 1 }]);
  });

  it('lista tipos con nombre, estado, página y tamaño', () => {
    servicio.listar('Libro', '1', 2, 10).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('nombre')).toBe('Libro');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 2 });
  });

  it('crea un tipo con POST y el cuerpo esperado', () => {
    servicio.crear({ nombre: 'Libro', sw: 1 }).subscribe();

    const req = httpMock.expectOne(URL_BASE);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Libro', sw: 1 });

    req.flush({ codtipo: 1, nombre: 'Libro', estado: 1, sw: 1 });
  });

  it('modifica un tipo con PUT a /{codtipo}', () => {
    servicio.modificar(7, { nombre: 'Revista', sw: 0 }).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nombre: 'Revista', sw: 0 });

    req.flush({ nombre: 'Revista', sw: 0 });
  });

  it('da de baja un tipo con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Tipo dado de baja correctamente');
  });

  it('habilita un tipo con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Tipo habilitado correctamente');
  });
});
