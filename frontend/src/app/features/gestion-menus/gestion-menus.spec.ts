import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { MenuGestion } from '../../model/menu-gestion.interface';
import { MenuService } from '../../services/menu.service';
import { MenusGestionService } from '../../services/menus-gestion.service';
import { GestionMenus } from './gestion-menus';

const MENU: MenuGestion = { codm: 2, nombre: 'Catálogo de Libros', estado: 1 };

describe('GestionMenus', () => {
  let fixture: ComponentFixture<GestionMenus>;
  let componente: GestionMenus;
  let menusService: jasmine.SpyObj<MenusGestionService>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(async () => {
    menusService = jasmine.createSpyObj<MenusGestionService>('MenusGestionService', [
      'listar',
      'crear',
      'modificar',
      'darDeBaja',
      'habilitar'
    ]);

    menusService.listar.and.returnValue(
      of({
        contenido: [MENU],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    menusService.crear.and.returnValue(
      of({ codm: 5, nombre: 'Novedades', estado: 1 })
    );
    menusService.modificar.and.returnValue(of({ nombre: 'Novedades' }));
    menusService.darDeBaja.and.returnValue(of('Menú dado de baja correctamente'));
    menusService.habilitar.and.returnValue(of('Menú habilitado correctamente'));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionMenus],
      providers: [
        provideRouter([]),
        { provide: MenusGestionService, useValue: menusService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionMenus);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga los menús al iniciar con los filtros por defecto', () => {
    expect(menusService.listar).toHaveBeenCalledWith('', '1', 0, 10);
    expect(componente.menus()).toEqual([MENU]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  Seguridad  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  Seguridad  ');
    expect(menusService.listar).toHaveBeenCalledWith('Seguridad', '1', 0, 10);
  });

  it('cambia de página y consulta el número solicitado', () => {
    menusService.listar.and.returnValue(
      of({
        contenido: [MENU],
        totalElementos: 1,
        totalPaginas: 3,
        paginaActual: 2
      })
    );
    componente.totalPaginas.set(3);

    componente.irAPagina(2);

    expect(componente.pagina()).toBe(2);
    expect(menusService.listar).toHaveBeenCalledWith('', '1', 2, 10);
  });

  it('no registra un nombre formado solo por espacios', () => {
    componente.abrirNuevo();
    componente.menuForm.setValue({ nombre: '   ' });

    componente.pedirConfirmacion();

    expect(componente.avisoMensaje()).toBe('El nombre del menú es obligatorio.');
    expect(menusService.crear).not.toHaveBeenCalled();
  });

  it('registra un menú con el nombre recortado', () => {
    componente.abrirNuevo();
    componente.menuForm.setValue({ nombre: '  Novedades  ' });

    componente.ejecutarGuardado();

    expect(menusService.crear).toHaveBeenCalledWith({
      nombre: 'Novedades'
    });
    expect(componente.avisoTitulo()).toBe('Menú registrado');
  });

  it('modifica un menú existente', () => {
    componente.abrirModificar(MENU);
    componente.menuForm.setValue({ nombre: 'Novedades' });

    componente.ejecutarGuardado();

    expect(menusService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'Novedades'
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('solicita confirmación y da de baja el menú', () => {
    componente.abrirConfirmarBaja(MENU);

    expect(componente.preguntaEstado()).toBe('Seguro de Eliminar Datos del Menú ?');

    componente.confirmarEstado();

    expect(menusService.darDeBaja).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita un menú dado de baja', () => {
    const menuBaja: MenuGestion = { ...MENU, estado: 0 };
    componente.abrirConfirmarHabilitar(menuBaja);

    expect(componente.preguntaEstado()).toBe('Seguro de Habilitar el Menú ?');

    componente.confirmarEstado();

    expect(menusService.habilitar).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Menú habilitado');
  });

  it('muestra el detalle del error del backend', () => {
    menusService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'Ya existe un menú con ese nombre' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe('Ya existe un menú con ese nombre');
  });
});
