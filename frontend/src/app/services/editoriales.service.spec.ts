import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from '../core/auth.interceptor';
import { EditorialesService } from './editoriales.service';

const TOKEN = 'token-de-prueba';
const URL_BASE = 'http://localhost:8080/api/editoriales';

describe('EditorialesService', () => {
  let servicio: EditorialesService;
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
    servicio = TestBed.inject(EditorialesService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('lista las opciones activas de editoriales', () => {
    servicio.listarOpciones().subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/opciones`);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);

    req.flush([{ code: 1, nombre: 'Planeta', estado: 1 }]);
  });

  it('lista editoriales con nombre, estado, página y tamaño', () => {
    servicio.listar('Planeta', '1', 2, 10).subscribe();

    const req = httpMock.expectOne(request => request.url === URL_BASE);

    expect(req.request.method).toBe('GET');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${TOKEN}`);
    expect(req.request.params.get('nombre')).toBe('Planeta');
    expect(req.request.params.get('estado')).toBe('1');
    expect(req.request.params.get('page')).toBe('2');
    expect(req.request.params.get('size')).toBe('10');

    req.flush({ contenido: [], totalElementos: 0, totalPaginas: 0, paginaActual: 2 });
  });

  it('crea una editorial con POST y el cuerpo esperado', () => {
    servicio.crear({ nombre: 'Planeta' }).subscribe();

    const req = httpMock.expectOne(URL_BASE);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ nombre: 'Planeta' });

    req.flush({ code: 1, nombre: 'Planeta', estado: 1 });
  });

  it('modifica una editorial con PUT a /{code}', () => {
    servicio.modificar(7, { nombre: 'Planeta Internacional' }).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({ nombre: 'Planeta Internacional' });

    req.flush({ nombre: 'Planeta Internacional' });
  });

  it('da de baja una editorial con PUT y respuesta de texto', () => {
    servicio.darDeBaja(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/baja`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Editorial dada de baja correctamente');
  });

  it('habilita una editorial con PUT y respuesta de texto', () => {
    servicio.habilitar(7).subscribe();

    const req = httpMock.expectOne(`${URL_BASE}/7/habilitar`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.responseType).toBe('text');

    req.flush('Editorial habilitada correctamente');
  });
});
