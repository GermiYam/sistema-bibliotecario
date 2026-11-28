import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Tipo } from '../../model/tipo.interface';
import { TiposService } from '../../services/tipos.service';
import { MenuService } from '../../services/menu.service';
import { GestionTipos } from './gestion-tipos';

const TIPO: Tipo = { codtipo: 2, nombre: 'Libro', estado: 1, sw: 1 };

describe('GestionTipos', () => {
  let fixture: ComponentFixture<GestionTipos>;
  let componente: GestionTipos;
  let tiposService: jasmine.SpyObj<TiposService>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(async () => {
    tiposService = jasmine.createSpyObj<TiposService>('TiposService', [
      'listar',
      'crear',
      'modificar',
      'darDeBaja',
      'habilitar'
    ]);

    tiposService.listar.and.returnValue(
      of({
        contenido: [TIPO],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    tiposService.crear.and.returnValue(
      of({ codtipo: 3, nombre: 'Revista', estado: 1, sw: 0 })
    );
    tiposService.modificar.and.returnValue(of({ nombre: 'Revista', sw: 0 }));
    tiposService.darDeBaja.and.returnValue(of('Tipo dado de baja correctamente'));
    tiposService.habilitar.and.returnValue(of('Tipo habilitado correctamente'));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionTipos],
      providers: [
        provideRouter([]),
        { provide: TiposService, useValue: tiposService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionTipos);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga los tipos al iniciar con los filtros por defecto', () => {
    expect(tiposService.listar).toHaveBeenCalledWith('', '1', 0, 10);
    expect(componente.tipos()).toEqual([TIPO]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  Libro  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  Libro  ');
    expect(tiposService.listar).toHaveBeenCalledWith('Libro', '1', 0, 10);
  });

  it('consulta de nuevo al cambiar el filtro de estado', () => {
    componente.cambiarEstado('0');

    expect(componente.filtroEstado()).toBe('0');
    expect(tiposService.listar).toHaveBeenCalledWith('', '0', 0, 10);
  });

  it('cambia de página y consulta el número solicitado', () => {
    tiposService.listar.and.returnValue(
      of({
        contenido: [TIPO],
        totalElementos: 1,
        totalPaginas: 3,
        paginaActual: 2
      })
    );
    componente.totalPaginas.set(3);

    componente.irAPagina(2);

    expect(componente.pagina()).toBe(2);
    expect(tiposService.listar).toHaveBeenCalledWith('', '1', 2, 10);
  });

  it('no registra un nombre formado solo por espacios', () => {
    componente.abrirNuevo();
    componente.tipoForm.setValue({ nombre: '   ', conDocumento: false });

    componente.pedirConfirmacion();

    expect(componente.avisoMensaje()).toBe('El nombre del tipo es obligatorio.');
    expect(tiposService.crear).not.toHaveBeenCalled();
  });

  it('registra un tipo sin documento con sw 0', () => {
    componente.abrirNuevo();
    componente.tipoForm.setValue({ nombre: '  Revista  ', conDocumento: false });

    componente.ejecutarGuardado();

    expect(tiposService.crear).toHaveBeenCalledWith({ nombre: 'Revista', sw: 0 });
    expect(componente.avisoTitulo()).toBe('Tipo registrado');
  });

  it('registra un tipo con documento con sw 1', () => {
    componente.abrirNuevo();
    componente.tipoForm.setValue({ nombre: 'Libro', conDocumento: true });

    componente.ejecutarGuardado();

    expect(tiposService.crear).toHaveBeenCalledWith({ nombre: 'Libro', sw: 1 });
  });

  it('modifica un tipo y refleja el estado de Con Documento', () => {
    componente.abrirModificar(TIPO);

    expect(componente.tipoForm.getRawValue().conDocumento).toBeTrue();

    componente.tipoForm.setValue({ nombre: 'Revista', conDocumento: false });
    componente.ejecutarGuardado();

    expect(tiposService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'Revista',
      sw: 0
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('solicita confirmación y da de baja el tipo', () => {
    componente.abrirConfirmarBaja(TIPO);

    expect(componente.preguntaEstado()).toBe('Seguro de Eliminar Datos del Tipo ?');

    componente.confirmarEstado();

    expect(tiposService.darDeBaja).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita un tipo dado de baja', () => {
    const tipoBaja: Tipo = { ...TIPO, estado: 0 };
    componente.abrirConfirmarHabilitar(tipoBaja);

    expect(componente.preguntaEstado()).toBe('Seguro de Habilitar el Tipo ?');

    componente.confirmarEstado();

    expect(tiposService.habilitar).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Tipo habilitado');
  });

  it('muestra el detalle del error del backend', () => {
    tiposService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'El nombre del tipo no puede superar los 40 caracteres' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe(
      'El nombre del tipo no puede superar los 40 caracteres'
    );
  });
});
