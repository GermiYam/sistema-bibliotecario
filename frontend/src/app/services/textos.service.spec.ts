import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { TextosService } from './textos.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/textos';

describe('TextosService', () => {
  let servicio: TextosService;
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
    servicio = TestBed.inject(TextosService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista textos con filtros y paginación', () => {
    servicio.listar('Lima', '1', 2, 3, 4, 1, 15).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('filtro')).toBe('Lima');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('code')).toBe('2');
    expect(req.request.params.get('coda')).toBe('3');
    expect(req.request.params.get('codtipo')).toBe('4');
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('15');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 1 });
  });

  it('omite los filtros opcionales cuando son nulos', () => {
    servicio.listar('', 'TODOS', null, null, null, 0, 15).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.params.has('code')).toBeFalse();
    expect(req.request.params.has('coda')).toBeFalse();
    expect(req.request.params.has('codtipo')).toBeFalse();

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 0 });
  });

  it('obtiene un texto por su código', () => {
    servicio.obtener(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('GET');

    req.flush({});
  });

  it('da de baja un texto con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Texto dado de baja correctamente');
  });

  it('habilita un texto con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Texto habilitado correctamente');
  });
});
