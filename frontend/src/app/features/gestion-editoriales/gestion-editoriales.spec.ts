import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Editorial } from '../../model/editorial.interface';
import { EditorialesService } from '../../services/editoriales.service';
import { MenuService } from '../../services/menu.service';
import { GestionEditoriales } from './gestion-editoriales';

const EDITORIAL: Editorial = { code: 2, nombre: 'Planeta', estado: 1 };

describe('GestionEditoriales', () => {
  let fixture: ComponentFixture<GestionEditoriales>;
  let componente: GestionEditoriales;
  let editorialesService: jasmine.SpyObj<EditorialesService>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(async () => {
    editorialesService = jasmine.createSpyObj<EditorialesService>('EditorialesService', [
      'listar',
      'crear',
      'modificar',
      'darDeBaja',
      'habilitar'
    ]);

    editorialesService.listar.and.returnValue(
      of({
        contenido: [EDITORIAL],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    editorialesService.crear.and.returnValue(
      of({ code: 3, nombre: 'Santillana', estado: 1 })
    );
    editorialesService.modificar.and.returnValue(of({ nombre: 'Planeta Internacional' }));
    editorialesService.darDeBaja.and.returnValue(of('Editorial dada de baja correctamente'));
    editorialesService.habilitar.and.returnValue(of('Editorial habilitada correctamente'));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionEditoriales],
      providers: [
        provideRouter([]),
        { provide: EditorialesService, useValue: editorialesService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionEditoriales);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga las editoriales al iniciar con los filtros por defecto', () => {
    expect(editorialesService.listar).toHaveBeenCalledWith('', '1', 0, 10);
    expect(componente.editoriales()).toEqual([EDITORIAL]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  Planeta  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  Planeta  ');
    expect(editorialesService.listar).toHaveBeenCalledWith('Planeta', '1', 0, 10);
  });

  it('cambia de página y consulta el número solicitado', () => {
    editorialesService.listar.and.returnValue(
      of({
        contenido: [EDITORIAL],
        totalElementos: 1,
        totalPaginas: 3,
        paginaActual: 2
      })
    );
    componente.totalPaginas.set(3);

    componente.irAPagina(2);

    expect(componente.pagina()).toBe(2);
    expect(editorialesService.listar).toHaveBeenCalledWith('', '1', 2, 10);
  });

  it('no registra un nombre formado solo por espacios', () => {
    componente.abrirNuevo();
    componente.editorialForm.setValue({ nombre: '   ' });

    componente.pedirConfirmacion();

    expect(componente.avisoMensaje()).toBe('El nombre de la editorial es obligatorio.');
    expect(editorialesService.crear).not.toHaveBeenCalled();
  });

  it('registra una editorial con el nombre recortado', () => {
    componente.abrirNuevo();
    componente.editorialForm.setValue({ nombre: '  Santillana  ' });

    componente.ejecutarGuardado();

    expect(editorialesService.crear).toHaveBeenCalledWith({ nombre: 'Santillana' });
    expect(componente.avisoTitulo()).toBe('Editorial registrada');
  });

  it('modifica una editorial existente', () => {
    componente.abrirModificar(EDITORIAL);
    componente.editorialForm.setValue({ nombre: 'Planeta Internacional' });

    componente.ejecutarGuardado();

    expect(editorialesService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'Planeta Internacional'
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('solicita confirmación y da de baja la editorial', () => {
    componente.abrirConfirmarBaja(EDITORIAL);

    expect(componente.preguntaEstado()).toBe('Seguro de Eliminar Datos de la Editorial ?');

    componente.confirmarEstado();

    expect(editorialesService.darDeBaja).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita una editorial dada de baja', () => {
    const editorialBaja: Editorial = { ...EDITORIAL, estado: 0 };
    componente.abrirConfirmarHabilitar(editorialBaja);

    expect(componente.preguntaEstado()).toBe('Seguro de Habilitar la Editorial ?');

    componente.confirmarEstado();

    expect(editorialesService.habilitar).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Editorial habilitada');
  });

  it('muestra el detalle del error del backend', () => {
    editorialesService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'El nombre de la editorial no puede superar los 40 caracteres' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe(
      'El nombre de la editorial no puede superar los 40 caracteres'
    );
  });
});
