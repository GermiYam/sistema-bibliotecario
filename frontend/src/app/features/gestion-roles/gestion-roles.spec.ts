import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Rol } from '../../model/rol.interface';
import { MenuService } from '../../services/menu.service';
import { RolesService } from '../../services/roles.service';
import { GestionRoles } from './gestion-roles';

const ROL: Rol = { codr: 2, nombre: 'ROLE_USER', estado: 1 };

describe('GestionRoles', () => {
  let fixture: ComponentFixture<GestionRoles>;
  let componente: GestionRoles;
  let rolesService: jasmine.SpyObj<RolesService>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(async () => {
    rolesService = jasmine.createSpyObj<RolesService>('RolesService', [
      'listar',
      'crear',
      'modificar',
      'darDeBaja',
      'habilitar'
    ]);

    rolesService.listar.and.returnValue(
      of({
        contenido: [ROL],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    rolesService.crear.and.returnValue(
      of({ codr: 3, nombre: 'ROLE_CONSULTA', estado: 1 })
    );
    rolesService.modificar.and.returnValue(of({ nombre: 'ROLE_BIBLIOTECARIO' }));
    rolesService.darDeBaja.and.returnValue(of('Rol dado de baja correctamente'));
    rolesService.habilitar.and.returnValue(of('Rol habilitado correctamente'));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionRoles],
      providers: [
        provideRouter([]),
        { provide: RolesService, useValue: rolesService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionRoles);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga los roles al iniciar con los filtros por defecto', () => {
    expect(rolesService.listar).toHaveBeenCalledWith('', '1', 0, 15);
    expect(componente.roles()).toEqual([ROL]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  ROLE_USER  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  ROLE_USER  ');
    expect(rolesService.listar).toHaveBeenCalledWith('ROLE_USER', '1', 0, 15);
  });

  it('cambia de página y consulta el número solicitado', () => {
    rolesService.listar.and.returnValue(
      of({
        contenido: [ROL],
        totalElementos: 1,
        totalPaginas: 3,
        paginaActual: 2
      })
    );
    componente.totalPaginas.set(3);

    componente.irAPagina(2);

    expect(componente.pagina()).toBe(2);
    expect(rolesService.listar).toHaveBeenCalledWith('', '1', 2, 15);
  });

  it('no registra un nombre formado solo por espacios', () => {
    componente.abrirNuevo();
    componente.rolForm.setValue({ nombre: '   ' });

    componente.pedirConfirmacion();

    expect(componente.avisoMensaje()).toBe('El nombre del rol es obligatorio.');
    expect(rolesService.crear).not.toHaveBeenCalled();
  });

  it('registra un rol con el nombre recortado y en mayúsculas', () => {
    componente.abrirNuevo();
    componente.rolForm.setValue({ nombre: '  role_consulta  ' });

    componente.ejecutarGuardado();

    expect(rolesService.crear).toHaveBeenCalledWith({
      nombre: 'ROLE_CONSULTA'
    });
    expect(componente.avisoTitulo()).toBe('Rol registrado');
  });

  it('modifica un rol existente', () => {
    componente.abrirModificar(ROL);
    componente.rolForm.setValue({ nombre: 'role_bibliotecario' });

    componente.ejecutarGuardado();

    expect(rolesService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'ROLE_BIBLIOTECARIO'
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('solicita confirmación y da de baja el rol', () => {
    componente.abrirConfirmarBaja(ROL);

    expect(componente.preguntaEstado()).toBe('Seguro de Eliminar Datos del Rol ?');

    componente.confirmarEstado();

    expect(rolesService.darDeBaja).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita un rol dado de baja', () => {
    const rolBaja: Rol = { ...ROL, estado: 0 };
    componente.abrirConfirmarHabilitar(rolBaja);

    expect(componente.preguntaEstado()).toBe('Seguro de Habilitar el Rol ?');

    componente.confirmarEstado();

    expect(rolesService.habilitar).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Rol habilitado');
  });

  it('no permite modificar ni dar de baja el rol ROLE_ADMIN', () => {
    const admin: Rol = { codr: 1, nombre: 'ROLE_ADMIN', estado: 1 };

    componente.abrirModificar(admin);
    expect(componente.rolEditando()).toBeNull();

    componente.abrirConfirmarBaja(admin);
    expect(componente.rolEstado()).toBeNull();
  });

  it('muestra el detalle del error del backend', () => {
    rolesService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'Ya existe un rol con ese nombre' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe('Ya existe un rol con ese nombre');
  });
});
