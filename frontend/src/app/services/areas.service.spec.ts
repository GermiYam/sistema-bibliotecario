import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { AreasService } from './areas.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/areas';

describe('AreasService', () => {
  let servicio: AreasService;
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
    servicio = TestBed.inject(AreasService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista las opciones activas de áreas', () => {
    servicio.listarOpciones().subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/opciones`);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);

    req.flush([{ coda: 1, nombre: 'Literatura', estado: 1 }]);
  });

  it('lista áreas con nombre, estado, página y tamaño', () => {
    servicio.listar('Sala', '1', 2, 10).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('nombre')).toBe('Sala');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 2 });
  });

  it('crea un área con POST y el cuerpo esperado', () => {
    servicio.crear({ nombre: 'Referencia' }).subscribe();

    const req = httpMock.expectOne(URL_BASE);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Referencia' });

    req.flush({ coda: 1, nombre: 'Referencia', estado: 1 });
  });

  it('modifica un área con PUT a /{coda}', () => {
    servicio.modificar(7, { nombre: 'Sala General' }).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nombre: 'Sala General' });

    req.flush({ nombre: 'Sala General' });
  });

  it('da de baja un área con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Área dada de baja correctamente');
  });

  it('habilita un área con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Área habilitada correctamente');
  });
});
