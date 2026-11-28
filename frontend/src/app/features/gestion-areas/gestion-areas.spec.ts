import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Area } from '../../model/area.interface';
import { AreasService } from '../../services/areas.service';
import { MenuService } from '../../services/menu.service';
import { GestionAreas } from './gestion-areas';

const AREA: Area = { coda: 2, nombre: 'Sala', estado: 1 };

describe('GestionAreas', () => {
  let fixture: ComponentFixture<GestionAreas>;
  let componente: GestionAreas;
  let areasService: jasmine.SpyObj<AreasService>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(async () => {
    areasService = jasmine.createSpyObj<AreasService>('AreasService', [
      'listar',
      'crear',
      'modificar',
      'darDeBaja',
      'habilitar'
    ]);

    areasService.listar.and.returnValue(
      of({
        contenido: [AREA],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    areasService.crear.and.returnValue(
      of({ coda: 3, nombre: 'Referencia', estado: 1 })
    );
    areasService.modificar.and.returnValue(of({ nombre: 'Sala General' }));
    areasService.darDeBaja.and.returnValue(of('Área dada de baja correctamente'));
    areasService.habilitar.and.returnValue(of('Área habilitada correctamente'));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionAreas],
      providers: [
        provideRouter([]),
        { provide: AreasService, useValue: areasService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionAreas);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga las áreas al iniciar con los filtros por defecto', () => {
    expect(areasService.listar).toHaveBeenCalledWith('', '1', 0, 10);
    expect(componente.areas()).toEqual([AREA]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  Sala  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  Sala  ');
    expect(areasService.listar).toHaveBeenCalledWith('Sala', '1', 0, 10);
  });

  it('cambia de página y consulta el número solicitado', () => {
    areasService.listar.and.returnValue(
      of({
        contenido: [AREA],
        totalElementos: 1,
        totalPaginas: 3,
        paginaActual: 2
      })
    );
    componente.totalPaginas.set(3);

    componente.irAPagina(2);

    expect(componente.pagina()).toBe(2);
    expect(areasService.listar).toHaveBeenCalledWith('', '1', 2, 10);
  });

  it('no registra un nombre formado solo por espacios', () => {
    componente.abrirNuevo();
    componente.areaForm.setValue({ nombre: '   ' });

    componente.pedirConfirmacion();

    expect(componente.avisoMensaje()).toBe('El nombre del área es obligatorio.');
    expect(areasService.crear).not.toHaveBeenCalled();
  });

  it('registra un área con el nombre recortado', () => {
    componente.abrirNuevo();
    componente.areaForm.setValue({ nombre: '  Referencia  ' });

    componente.ejecutarGuardado();

    expect(areasService.crear).toHaveBeenCalledWith({
      nombre: 'Referencia'
    });
    expect(componente.avisoTitulo()).toBe('Área registrada');
  });

  it('modifica un área existente', () => {
    componente.abrirModificar(AREA);
    componente.areaForm.setValue({ nombre: 'Sala General' });

    componente.ejecutarGuardado();

    expect(areasService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'Sala General'
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('solicita confirmación y da de baja el área', () => {
    componente.abrirConfirmarBaja(AREA);

    expect(componente.preguntaEstado()).toBe('Seguro de Eliminar Datos del Area ?');

    componente.confirmarEstado();

    expect(areasService.darDeBaja).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita un área dada de baja', () => {
    const areaBaja: Area = { ...AREA, estado: 0 };
    componente.abrirConfirmarHabilitar(areaBaja);

    expect(componente.preguntaEstado()).toBe('Seguro de Habilitar el Area ?');

    componente.confirmarEstado();

    expect(areasService.habilitar).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Área habilitada');
  });

  it('muestra el detalle del error del backend', () => {
    areasService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'El nombre del área no puede superar los 40 caracteres' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe(
      'El nombre del área no puede superar los 40 caracteres'
    );
  });
});
