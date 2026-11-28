import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Autor } from '../../model/autor.interface';
import { AutoresService } from '../../services/autores.service';
import { MenuService } from '../../services/menu.service';
import { GestionAutores } from './gestion-autores';

const AUTOR: Autor = {
  coda: 2,
  nombre: 'Miguel',
  ap: 'Cervantes',
  am: 'Saavedra',
  genero: 'M',
  estado: 1
};

describe('GestionAutores', () => {
  let fixture: ComponentFixture<GestionAutores>;
  let componente: GestionAutores;
  let autoresService: jasmine.SpyObj<AutoresService>;
  let modalService: jasmine.SpyObj<ModalService>;

  beforeEach(async () => {
    autoresService = jasmine.createSpyObj<AutoresService>('AutoresService', [
      'listar',
      'obtener',
      'crear',
      'modificar',
      'darDeBaja',
      'habilitar'
    ]);

    autoresService.listar.and.returnValue(
      of({
        contenido: [AUTOR],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    autoresService.obtener.and.returnValue(
      of({ nombre: 'Miguel', ap: 'Cervantes', am: 'Saavedra', genero: 'M' })
    );
    autoresService.crear.and.returnValue(
      of({
        coda: 3,
        nombre: 'Gabriel',
        ap: 'García',
        am: 'Márquez',
        genero: 'M',
        estado: 1
      })
    );
    autoresService.modificar.and.returnValue(
      of({ nombre: 'Miguel', ap: 'Cervantes', am: null, genero: 'M' })
    );
    autoresService.darDeBaja.and.returnValue(of('Autor dado de baja correctamente'));
    autoresService.habilitar.and.returnValue(of('Autor habilitado correctamente'));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionAutores],
      providers: [
        provideRouter([]),
        { provide: AutoresService, useValue: autoresService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionAutores);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga los autores al iniciar con los filtros por defecto', () => {
    expect(autoresService.listar).toHaveBeenCalledWith('', '1', 0, 10);
    expect(componente.autores()).toEqual([AUTOR]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  Cervantes  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  Cervantes  ');
    expect(autoresService.listar).toHaveBeenCalledWith('Cervantes', '1', 0, 10);
  });

  it('consulta de nuevo al cambiar el filtro de estado', () => {
    componente.cambiarEstado('0');

    expect(componente.filtroEstado()).toBe('0');
    expect(autoresService.listar).toHaveBeenCalledWith('', '0', 0, 10);
  });

  it('cambia de página y consulta el número solicitado', () => {
    autoresService.listar.and.returnValue(
      of({
        contenido: [AUTOR],
        totalElementos: 1,
        totalPaginas: 3,
        paginaActual: 2
      })
    );
    componente.totalPaginas.set(3);

    componente.irAPagina(2);

    expect(componente.pagina()).toBe(2);
    expect(autoresService.listar).toHaveBeenCalledWith('', '1', 2, 10);
  });

  it('no registra un nombre formado solo por espacios', () => {
    componente.abrirNuevo();
    componente.autorForm.setValue({
      nombre: '   ',
      ap: '',
      am: '',
      genero: 'M'
    });

    componente.pedirConfirmacion();

    expect(componente.avisoMensaje()).toBe('El nombre del autor es obligatorio.');
    expect(autoresService.crear).not.toHaveBeenCalled();
  });

  it('permite registrar un autor sin apellidos', () => {
    componente.abrirNuevo();
    componente.autorForm.setValue({
      nombre: 'Gabriel',
      ap: '   ',
      am: '',
      genero: 'M'
    });

    componente.pedirConfirmacion();
    componente.confirmarGuardado();

    expect(autoresService.crear).toHaveBeenCalledWith({
      nombre: 'Gabriel',
      ap: null,
      am: null,
      genero: 'M'
    });
    expect(componente.avisoTitulo()).toBe('Autor registrado');
  });

  it('permite modificar un autor sin apellidos', () => {
    componente.abrirModificar(AUTOR);
    componente.autorForm.setValue({
      nombre: 'Miguel',
      ap: '',
      am: '',
      genero: 'M'
    });

    componente.ejecutarGuardado();

    expect(autoresService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'Miguel',
      ap: null,
      am: null,
      genero: 'M'
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('registra un autor y convierte los apellidos vacíos en null', () => {
    componente.abrirNuevo();
    componente.autorForm.setValue({
      nombre: '  Gabriel  ',
      ap: '  García  ',
      am: '   ',
      genero: 'M'
    });

    componente.ejecutarGuardado();

    expect(autoresService.crear).toHaveBeenCalledWith({
      nombre: 'Gabriel',
      ap: 'García',
      am: null,
      genero: 'M'
    });
    expect(componente.avisoTitulo()).toBe('Autor registrado');
  });

  it('modifica un autor y conserva el género seleccionado', () => {
    componente.abrirModificar(AUTOR);

    expect(componente.autorForm.getRawValue().genero).toBe('M');

    componente.autorForm.setValue({
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: '',
      genero: 'M'
    });
    componente.ejecutarGuardado();

    expect(autoresService.modificar).toHaveBeenCalledWith(2, {
      nombre: 'Miguel',
      ap: 'Cervantes',
      am: null,
      genero: 'M'
    });
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('carga el detalle del autor e imprime los datos', () => {
    const imprimir = spyOn(window, 'print');

    componente.abrirVer(AUTOR);

    expect(autoresService.obtener).toHaveBeenCalledWith(2);
    expect(componente.detalleVer()?.nombre).toBe('Miguel');
    expect(modalService.mostrar).toHaveBeenCalled();

    componente.imprimirDetalle();

    expect(imprimir).toHaveBeenCalled();
  });

  it('solicita confirmación y da de baja el autor', () => {
    componente.abrirConfirmarBaja(AUTOR);

    expect(componente.preguntaEstado()).toBe('Seguro de Eliminar Datos del Autor ?');

    componente.confirmarEstado();

    expect(autoresService.darDeBaja).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita un autor dado de baja', () => {
    const autorBaja: Autor = { ...AUTOR, estado: 0 };
    componente.abrirConfirmarHabilitar(autorBaja);

    expect(componente.preguntaEstado()).toBe('Seguro de Habilitar el Autor ?');

    componente.confirmarEstado();

    expect(autoresService.habilitar).toHaveBeenCalledWith(2);
    expect(componente.avisoTitulo()).toBe('Autor habilitado');
  });

  it('muestra el detalle del error del backend', () => {
    autoresService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'El nombre del autor no puede superar los 60 caracteres' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe(
      'El nombre del autor no puede superar los 60 caracteres'
    );
  });
});
