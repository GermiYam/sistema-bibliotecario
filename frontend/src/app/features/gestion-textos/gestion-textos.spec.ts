import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Area } from '../../model/area.interface';
import { Autor } from '../../model/autor.interface';
import { Editorial } from '../../model/editorial.interface';
import { Texto } from '../../model/texto.interface';
import { Tipo } from '../../model/tipo.interface';
import { AreasService } from '../../services/areas.service';
import { AutoresService } from '../../services/autores.service';
import { EditorialesService } from '../../services/editoriales.service';
import { MenuService } from '../../services/menu.service';
import { TextosService } from '../../services/textos.service';
import { TiposService } from '../../services/tipos.service';
import { GestionTextos } from './gestion-textos';

const AREA: Area = { coda: 2, nombre: 'Literatura', estado: 1 };
const EDITORIAL: Editorial = { code: 1, nombre: 'Vara y Cayado', estado: 1 };
const AUTOR: Autor = {
  coda: 1,
  nombre: 'Adriana',
  ap: 'Lima',
  am: null,
  genero: 'F',
  estado: 1
};
const TIPO: Tipo = {
  codtipo: 1,
  nombre: 'Libro',
  estado: 1,
  sw: 1,
  documento: null
};
const TIPO_CON_DOCUMENTO: Tipo = {
  ...TIPO,
  documento: 'libro.pdf'
};

const TEXTO: Texto = {
  codt: 1,
  titulo: 'Cien años de soledad',
  resumen: 'Novela emblemática del realismo mágico.',
  isbn: '978-0307474728',
  edicion: 1,
  fechapub: '1967-05-30',
  estado: 1,
  area: AREA,
  editorial: EDITORIAL,
  autores: [AUTOR],
  tipos: [TIPO_CON_DOCUMENTO]
};

describe('GestionTextos', () => {
  let fixture: ComponentFixture<GestionTextos>;
  let componente: GestionTextos;
  let textosService: jasmine.SpyObj<TextosService>;
  let areasService: jasmine.SpyObj<AreasService>;
  let autoresService: jasmine.SpyObj<AutoresService>;
  let editorialesService: jasmine.SpyObj<EditorialesService>;
  let tiposService: jasmine.SpyObj<TiposService>;
  let modalService: jasmine.SpyObj<ModalService>;

  function prepararFormularioNuevo(): void {
    componente.abrirNuevo();
    componente.textoForm.patchValue({
      titulo: 'Nuevo texto',
      code: 1,
      coda: 2
    });
    componente.agregarTipo({
      target: { value: '1' }
    } as unknown as Event);
    componente.autoresForm.at(0).setValue(1);

    const archivo = new File(['%PDF-1.4'], 'libro.pdf', {
      type: 'application/pdf'
    });

    componente.seleccionarDocumento(
      {
        target: { files: [archivo], value: '' }
      } as unknown as Event,
      1
    );
  }

  beforeEach(async () => {
    textosService = jasmine.createSpyObj<TextosService>('TextosService', [
      'listar',
      'obtener',
      'crear',
      'actualizar',
      'darDeBaja',
      'habilitar'
    ]);

    textosService.listar.and.returnValue(
      of({
        contenido: [TEXTO],
        totalElementos: 1,
        totalPaginas: 1,
        paginaActual: 0
      })
    );
    textosService.obtener.and.returnValue(of(TEXTO));
    textosService.crear.and.returnValue(of({ ...TEXTO, codt: 2 }));
    textosService.actualizar.and.returnValue(of(TEXTO));
    textosService.darDeBaja.and.returnValue(of('Texto dado de baja correctamente'));
    textosService.habilitar.and.returnValue(of('Texto habilitado correctamente'));

    areasService = jasmine.createSpyObj<AreasService>('AreasService', [
      'listarOpciones'
    ]);
    autoresService = jasmine.createSpyObj<AutoresService>('AutoresService', [
      'listarOpciones'
    ]);
    editorialesService = jasmine.createSpyObj<EditorialesService>('EditorialesService', [
      'listarOpciones'
    ]);
    tiposService = jasmine.createSpyObj<TiposService>('TiposService', [
      'listarOpciones'
    ]);

    areasService.listarOpciones.and.returnValue(of([AREA]));
    autoresService.listarOpciones.and.returnValue(of([AUTOR]));
    editorialesService.listarOpciones.and.returnValue(of([EDITORIAL]));
    tiposService.listarOpciones.and.returnValue(of([TIPO]));

    modalService = jasmine.createSpyObj<ModalService>('ModalService', ['mostrar', 'cerrar']);

    await TestBed.configureTestingModule({
      imports: [GestionTextos],
      providers: [
        provideRouter([]),
        { provide: TextosService, useValue: textosService },
        { provide: AreasService, useValue: areasService },
        { provide: AutoresService, useValue: autoresService },
        { provide: EditorialesService, useValue: editorialesService },
        { provide: TiposService, useValue: tiposService },
        { provide: ModalService, useValue: modalService },
        { provide: MenuService, useValue: { menus: signal([]) } }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(GestionTextos);
    componente = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('carga los textos y las opciones al iniciar', () => {
    expect(textosService.listar).toHaveBeenCalledWith(
      '',
      '1',
      null,
      null,
      null,
      0,
      15
    );
    expect(componente.textos()).toEqual([TEXTO]);
    expect(componente.areas()).toEqual([AREA]);
    expect(componente.editoriales()).toEqual([EDITORIAL]);
    expect(componente.tipos()).toEqual([TIPO]);
    expect(componente.autoresOpciones()).toEqual([AUTOR]);
  });

  it('busca con el texto recortado al presionar Enter', () => {
    const input = document.createElement('input');
    input.value = '  Lima  ';

    componente.buscarAlPresionarEnter({ target: input } as unknown as Event);

    expect(componente.filtroTexto()).toBe('  Lima  ');
    expect(textosService.listar).toHaveBeenCalledWith(
      'Lima',
      '1',
      null,
      null,
      null,
      0,
      15
    );
  });

  it('aplica los filtros de editorial, área y tipo', () => {
    componente.cambiarEditorial({ target: { value: '1' } } as unknown as Event);
    expect(textosService.listar).toHaveBeenCalledWith(
      '',
      '1',
      1,
      null,
      null,
      0,
      15
    );

    componente.cambiarArea({ target: { value: '2' } } as unknown as Event);
    expect(textosService.listar).toHaveBeenCalledWith(
      '',
      '1',
      1,
      2,
      null,
      0,
      15
    );

    componente.cambiarTipo({ target: { value: '1' } } as unknown as Event);
    expect(textosService.listar).toHaveBeenCalledWith(
      '',
      '1',
      1,
      2,
      1,
      0,
      15
    );
  });

  it('limpia el filtro cuando se selecciona Todas', () => {
    componente.cambiarEditorial({ target: { value: '' } } as unknown as Event);

    expect(componente.filtroEditorial()).toBeNull();
    expect(textosService.listar).toHaveBeenCalledWith(
      '',
      '1',
      null,
      null,
      null,
      0,
      15
    );
  });

  it('abre el modal para registrar un texto', () => {
    componente.abrirNuevo();

    expect(componente.modoFormulario()).toBe('nuevo');
    expect(componente.textoForm.getRawValue().titulo).toBe('');
    expect(componente.autoresForm.length).toBe(1);
    expect(componente.autoresForm.at(0).value).toBeNull();
    expect(componente.tiposSeleccionados()).toEqual([]);
    expect(modalService.mostrar).toHaveBeenCalled();
  });

  it('abre el modal de modificación con los datos del texto', () => {
    componente.abrirModificar(TEXTO);

    const datos = componente.textoForm.getRawValue();

    expect(textosService.obtener).toHaveBeenCalledWith(1);
    expect(componente.modoFormulario()).toBe('modificar');
    expect(datos.titulo).toBe(TEXTO.titulo);
    expect(datos.code).toBe(1);
    expect(datos.coda).toBe(2);
    expect(componente.autoresForm.at(0).value).toBe(1);
    expect(componente.tiposSeleccionados().length).toBe(1);
    expect(componente.tiposSeleccionados()[0].tipo.codtipo).toBe(1);
    expect(componente.tiposSeleccionados()[0].documento).toBe('libro.pdf');
    expect(modalService.mostrar).toHaveBeenCalled();
  });

  it('agrega y quita tipos sin permitir duplicados', () => {
    componente.abrirNuevo();

    componente.agregarTipo({ target: { value: '1' } } as unknown as Event);
    expect(componente.tiposSeleccionados().length).toBe(1);

    componente.agregarTipo({ target: { value: '1' } } as unknown as Event);
    expect(componente.tiposSeleccionados().length).toBe(1);
    expect(componente.errorTipo()).toBe('El tipo ya está seleccionado.');

    componente.quitarTipo(1);
    expect(componente.tiposSeleccionados().length).toBe(0);
  });

  it('agrega y quita filas de autores', () => {
    componente.abrirNuevo();

    componente.agregarAutor();
    expect(componente.autoresForm.length).toBe(2);

    componente.quitarAutor(0);
    expect(componente.autoresForm.length).toBe(1);
  });

  it('valida que el documento digital sea PDF', () => {
    componente.abrirNuevo();
    componente.agregarTipo({ target: { value: '1' } } as unknown as Event);

    const invalido = new File(['texto'], 'documento.txt', {
      type: 'text/plain'
    });

    componente.seleccionarDocumento(
      {
        target: { files: [invalido], value: '' }
      } as unknown as Event,
      1
    );

    expect(componente.tiposSeleccionados()[0].error).toBe(
      'El documento debe ser un archivo PDF.'
    );
    expect(componente.tiposSeleccionados()[0].archivo).toBeNull();

    const valido = new File(['%PDF-1.4'], 'libro.pdf', {
      type: 'application/pdf'
    });

    componente.seleccionarDocumento(
      {
        target: { files: [valido], value: '' }
      } as unknown as Event,
      1
    );

    expect(componente.tiposSeleccionados()[0].archivo).toBe(valido);
    expect(componente.tiposSeleccionados()[0].documento).toBe('libro.pdf');
    expect(componente.tiposSeleccionados()[0].error).toBe('');
  });

  it('no permite guardar sin tipo, autor ni documento digital', () => {
    componente.abrirNuevo();
    componente.textoForm.patchValue({
      titulo: 'Nuevo texto',
      code: 1,
      coda: 2
    });

    expect(componente.puedeGuardar()).toBeFalse();
    componente.pedirConfirmacion();
    expect(componente.avisoMensaje()).toBe('Debe seleccionar al menos un tipo.');

    componente.agregarTipo({ target: { value: '1' } } as unknown as Event);
    expect(componente.puedeGuardar()).toBeFalse();
    componente.pedirConfirmacion();
    expect(componente.avisoMensaje()).toBe('Debe seleccionar al menos un autor.');

    componente.autoresForm.at(0).setValue(1);
    expect(componente.puedeGuardar()).toBeFalse();
    componente.pedirConfirmacion();
    expect(componente.avisoMensaje()).toBe(
      'Debe adjuntar el documento digital del tipo Libro.'
    );
    expect(textosService.crear).not.toHaveBeenCalled();
  });

  it('no permite guardar con autores duplicados', () => {
    prepararFormularioNuevo();
    componente.agregarAutor();
    componente.autoresForm.at(1).setValue(1);

    expect(componente.hayAutoresDuplicados()).toBeTrue();
    expect(componente.puedeGuardar()).toBeFalse();

    componente.ejecutarGuardado();

    expect(componente.avisoMensaje()).toBe('No se puede repetir un autor.');
    expect(textosService.crear).not.toHaveBeenCalled();
  });

  it('registra un texto con sus tipos y autores', () => {
    prepararFormularioNuevo();

    componente.ejecutarGuardado();

    expect(textosService.crear).toHaveBeenCalledWith(
      jasmine.objectContaining({
        titulo: 'Nuevo texto',
        code: 1,
        coda: 2,
        codtipos: [1],
        autores: [1]
      }),
      jasmine.any(Map)
    );
    expect(componente.avisoTitulo()).toBe('Texto registrado');
  });

  it('solicita confirmación antes de registrar', () => {
    prepararFormularioNuevo();

    componente.pedirConfirmacion();

    expect(componente.preguntaConfirmar()).toBe(
      '¿Desea registrar este texto..?'
    );

    componente.confirmarGuardado();

    expect(textosService.crear).toHaveBeenCalled();
  });

  it('modifica un texto existente', () => {
    componente.abrirModificar(TEXTO);
    componente.textoForm.patchValue({ titulo: 'Texto modificado' });

    componente.ejecutarGuardado();

    expect(textosService.actualizar).toHaveBeenCalledWith(
      1,
      jasmine.objectContaining({
        titulo: 'Texto modificado',
        codtipos: [1],
        autores: [1]
      }),
      jasmine.any(Map)
    );
    expect(componente.avisoTitulo()).toBe('Datos actualizados');
  });

  it('cierra el modal de texto', () => {
    componente.cerrarModalTexto();

    expect(modalService.cerrar).toHaveBeenCalled();
  });

  it('carga el detalle del texto al abrir el ojo', () => {
    componente.abrirDetalle(TEXTO);

    expect(textosService.obtener).toHaveBeenCalledWith(1);
    expect(componente.textoDetalle()).toEqual(TEXTO);
    expect(componente.cargandoDetalle()).toBeFalse();
    expect(modalService.mostrar).toHaveBeenCalled();
  });

  it('solicita confirmación y da de baja el texto', () => {
    componente.abrirConfirmarBaja(TEXTO);

    expect(componente.preguntaEstado()).toBe('¿Seguro de dar de baja este texto?');

    componente.confirmarEstado();

    expect(textosService.darDeBaja).toHaveBeenCalledWith(1);
    expect(componente.avisoTitulo()).toBe('Baja registrada');
  });

  it('habilita un texto dado de baja', () => {
    const textoBaja: Texto = { ...TEXTO, estado: 0 };
    componente.abrirConfirmarHabilitar(textoBaja);

    expect(componente.preguntaEstado()).toBe('¿Seguro de habilitar este texto?');

    componente.confirmarEstado();

    expect(textosService.habilitar).toHaveBeenCalledWith(1);
    expect(componente.avisoTitulo()).toBe('Texto habilitado');
  });

  it('formatea los autores y tipos del texto', () => {
    expect(componente.nombresAutores(TEXTO)).toBe('Adriana Lima');
    expect(componente.nombresTipos(TEXTO)).toBe('Libro');
  });

  it('muestra el detalle del error del backend', () => {
    textosService.listar.and.returnValue(
      throwError(
        () =>
          ({
            status: 400,
            error: { detail: 'El filtro no es válido' }
          }) as HttpErrorResponse
      )
    );

    componente.buscar();

    expect(componente.avisoMensaje()).toBe('El filtro no es válido');
  });
});
