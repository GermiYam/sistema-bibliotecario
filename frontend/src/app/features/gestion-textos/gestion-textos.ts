import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter, forkJoin } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Area } from '../../model/area.interface';
import { Autor } from '../../model/autor.interface';
import { Editorial } from '../../model/editorial.interface';
import { Texto, TextoRequest } from '../../model/texto.interface';
import { Tipo } from '../../model/tipo.interface';
import { MenuService } from '../../services/menu.service';
import { AreasService } from '../../services/areas.service';
import { AutoresService } from '../../services/autores.service';
import { EditorialesService } from '../../services/editoriales.service';
import { TiposService } from '../../services/tipos.service';
import { TextosService } from '../../services/textos.service';

type FiltroEstado = '1' | '0' | 'TODOS';

interface TipoSeleccionado {
  tipo: Tipo;
  archivo: File | null;
  documento: string | null;
  error: string;
}

@Component({
  selector: 'app-gestion-textos',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-textos.html',
  styleUrls: ['../gestion-crud.css', './gestion-textos.css']
})
export class GestionTextos implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly textosService = inject(TextosService);
  private readonly areasService = inject(AreasService);
  private readonly autoresService = inject(AutoresService);
  private readonly editorialesService = inject(EditorialesService);
  private readonly tiposService = inject(TiposService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);
  private readonly navegacionActualizada = signal(0);

  private readonly TAMANO_PAGINA = 15;
  private readonly TAMANO_MAXIMO_DOCUMENTO = 20 * 1024 * 1024;
  private peticionListado = 0;

  readonly nombreProceso = computed(() => {
    this.navegacionActualizada();
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;

    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);

    return proceso?.nombre ?? 'Gestión Textos';
  });

  filtroTexto = signal<string>('');
  filtroEstado = signal<FiltroEstado>('1');
  filtroEditorial = signal<number | null>(null);
  filtroArea = signal<number | null>(null);
  filtroTipo = signal<number | null>(null);

  pagina = signal<number>(0);
  totalPaginas = signal<number>(0);

  textos = signal<Texto[]>([]);
  cargando = signal<boolean>(false);

  editoriales = signal<Editorial[]>([]);
  areas = signal<Area[]>([]);
  tipos = signal<Tipo[]>([]);
  autoresOpciones = signal<Autor[]>([]);

  readonly paginasVisibles = computed(() => {
    const total = this.totalPaginas();
    const actual = this.pagina();
    if (total <= 0) return [];

    const inicio = Math.min(Math.max(actual - 2, 0), Math.max(total - 5, 0));
    const paginas: number[] = [];
    for (let i = inicio; i < Math.min(inicio + 5, total); i++) {
      paginas.push(i);
    }
    return paginas;
  });

  @ViewChild('modalTexto') modalTextoElement!: ElementRef;
  @ViewChild('modalConfirmar') modalConfirmarElement!: ElementRef;
  @ViewChild('modalDetalle') modalDetalleElement!: ElementRef;
  @ViewChild('modalEstado') modalEstadoElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  modoFormulario = signal<'nuevo' | 'modificar'>('nuevo');
  textoEditando = signal<Texto | null>(null);
  guardando = signal<boolean>(false);
  preguntaConfirmar = signal<string>('');

  tiposSeleccionados = signal<TipoSeleccionado[]>([]);
  errorTipo = signal<string>('');

  textoForm = new FormGroup({
    titulo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(150)]
    }),
    code: new FormControl<number | null>(null, {
      validators: [Validators.required]
    }),
    coda: new FormControl<number | null>(null, {
      validators: [Validators.required]
    }),
    isbn: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(20)]
    }),
    edicion: new FormControl<number | null>(null),
    fechapub: new FormControl('', { nonNullable: true }),
    resumen: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(1000)]
    })
  });

  autoresForm = new FormArray<FormControl<number | null>>([]);

  textoDetalle = signal<Texto | null>(null);
  cargandoDetalle = signal<boolean>(false);

  accionEstado = signal<'baja' | 'habilitar'>('baja');
  preguntaEstado = signal<string>('');
  textoEstado = signal<Texto | null>(null);
  procesandoEstado = signal<boolean>(false);

  avisoTitulo = signal<string>('');
  avisoMensaje = signal<string>('');
  avisoTipo = signal<'exito' | 'error'>('exito');

  constructor() {
    this.router.events
      .pipe(
        filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.navegacionActualizada.update(valor => valor + 1));

    this.cargarOpciones();
    this.buscar();
  }

  buscarAlPresionarEnter(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.filtroTexto.set(input.value);
    this.pagina.set(0);
    this.buscar();
  }

  cambiarEstado(estado: FiltroEstado): void {
    if (this.filtroEstado() === estado) return;
    this.filtroEstado.set(estado);
    this.pagina.set(0);
    this.buscar();
  }

  cambiarEditorial(event: Event): void {
    this.filtroEditorial.set(this.valorSelect(event));
    this.pagina.set(0);
    this.buscar();
  }

  cambiarArea(event: Event): void {
    this.filtroArea.set(this.valorSelect(event));
    this.pagina.set(0);
    this.buscar();
  }

  cambiarTipo(event: Event): void {
    this.filtroTipo.set(this.valorSelect(event));
    this.pagina.set(0);
    this.buscar();
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginas() || pagina === this.pagina()) return;
    this.pagina.set(pagina);
    this.buscar();
  }

  buscar(): void {
    this.cargando.set(true);
    const generacion = ++this.peticionListado;

    this.textosService
      .listar(
        this.filtroTexto().trim(),
        this.filtroEstado(),
        this.filtroEditorial(),
        this.filtroArea(),
        this.filtroTipo(),
        this.pagina(),
        this.TAMANO_PAGINA
      )
      .subscribe({
        next: resp => {
          if (generacion !== this.peticionListado) return;

          this.textos.set(resp.contenido);
          this.totalPaginas.set(resp.totalPaginas);
          this.pagina.set(resp.paginaActual);
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (generacion !== this.peticionListado) return;

          this.cargando.set(false);
          this.textos.set([]);
          this.totalPaginas.set(0);
          this.mostrarErrorSesion(err, 'No se pudo cargar la lista de textos.');
        }
      });
  }

  abrirNuevo(): void {
    this.modoFormulario.set('nuevo');
    this.textoEditando.set(null);
    this.textoForm.reset({
      titulo: '',
      code: null,
      coda: null,
      isbn: '',
      edicion: null,
      fechapub: '',
      resumen: ''
    });
    this.autoresForm.clear();
    this.autoresForm.push(new FormControl<number | null>(null));
    this.tiposSeleccionados.set([]);
    this.errorTipo.set('');
    this.guardando.set(false);
    this.preguntaConfirmar.set('');
    this.mostrarModal(this.modalTextoElement);
  }

  abrirModificar(texto: Texto): void {
    this.textosService.obtener(texto.codt).subscribe({
      next: detalle => {
        this.modoFormulario.set('modificar');
        this.textoEditando.set(detalle);
        this.textoForm.reset({
          titulo: detalle.titulo,
          code: detalle.editorial.code,
          coda: detalle.area.coda,
          isbn: detalle.isbn ?? '',
          edicion: detalle.edicion,
          fechapub: detalle.fechapub ?? '',
          resumen: detalle.resumen ?? ''
        });

        this.autoresForm.clear();
        for (const autor of detalle.autores ?? []) {
          this.autoresForm.push(new FormControl<number | null>(autor.coda));
        }

        if (this.autoresForm.length === 0) {
          this.autoresForm.push(new FormControl<number | null>(null));
        }

        this.agregarAutoresFaltantes(detalle.autores ?? []);

        this.tiposSeleccionados.set(
          (detalle.tipos ?? []).map(tipo => ({
            tipo,
            archivo: null,
            documento: tipo.documento ?? null,
            error: ''
          }))
        );

        this.errorTipo.set('');
        this.guardando.set(false);
        this.preguntaConfirmar.set('');
        this.mostrarModal(this.modalTextoElement);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudo cargar los datos del texto.');
      }
    });
  }

  cerrarModalTexto(): void {
    this.cerrarModal(this.modalTextoElement);
  }

  agregarTipo(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const valor = select.value;
    select.value = '';
    this.errorTipo.set('');

    if (valor === '') return;

    const codtipo = Number(valor);
    if (!Number.isInteger(codtipo)) return;

    if (this.tipoSeleccionado(codtipo)) {
      this.errorTipo.set('El tipo ya está seleccionado.');
      return;
    }

    const tipo = this.tipos().find(item => item.codtipo === codtipo);
    if (!tipo) {
      this.errorTipo.set('El tipo seleccionado no está disponible.');
      return;
    }

    this.tiposSeleccionados.update(items => [
      ...items,
      {
        tipo,
        archivo: null,
        documento: tipo.documento ?? null,
        error: ''
      }
    ]);
  }

  tipoSeleccionado(codtipo: number): boolean {
    return this.tiposSeleccionados().some(item => item.tipo.codtipo === codtipo);
  }

  quitarTipo(codtipo: number): void {
    this.tiposSeleccionados.update(items =>
      items.filter(item => item.tipo.codtipo !== codtipo)
    );
  }

  seleccionarDocumento(event: Event, codtipo: number): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';

    const actual = this.tiposSeleccionados().find(
      item => item.tipo.codtipo === codtipo
    );

    if (!actual || !archivo) return;

    const nombreValido = archivo.name.toLowerCase().endsWith('.pdf');
    const tipoValido = archivo.type === 'application/pdf'
      || archivo.type === 'application/octet-stream'
      || archivo.type === '';

    if (!nombreValido || !tipoValido) {
      this.actualizarTipo(codtipo, {
        ...actual,
        archivo: null,
        error: 'El documento debe ser un archivo PDF.'
      });
      return;
    }

    if (archivo.size > this.TAMANO_MAXIMO_DOCUMENTO) {
      this.actualizarTipo(codtipo, {
        ...actual,
        archivo: null,
        error: 'El documento no debe superar los 20 MB.'
      });
      return;
    }

    this.actualizarTipo(codtipo, {
      ...actual,
      archivo,
      documento: archivo.name,
      error: ''
    });
  }

  agregarAutor(): void {
    this.autoresForm.push(new FormControl<number | null>(null));
  }

  quitarAutor(indice: number): void {
    this.autoresForm.removeAt(indice);
  }

  autoresDisponibles(indice: number): Autor[] {
    const seleccionados = this.autoresForm.controls
      .map((control, posicion) => posicion === indice ? null : control.value)
      .filter((valor): valor is number => valor != null);

    return this.autoresOpciones()
      .filter(autor => !seleccionados.includes(autor.coda));
  }

  hayAutoresDuplicados(): boolean {
    const valores = this.autoresForm.controls
      .map(control => control.value)
      .filter((valor): valor is number => valor != null);

    return new Set(valores).size !== valores.length;
  }

  nombreAutor(autor: Autor): string {
    return [autor.nombre, autor.ap, autor.am]
      .filter(parte => parte != null && parte !== '')
      .join(' ');
  }

  puedeGuardar(): boolean {
    return this.validarFormulario() === null;
  }

  pedirConfirmacion(): void {
    if (this.guardando()) return;

    const error = this.validarFormulario();
    if (error) {
      this.mostrarAviso('Datos incompletos', error, 'error');
      return;
    }

    this.preguntaConfirmar.set(
      this.modoFormulario() === 'nuevo'
        ? '¿Desea registrar este texto..?'
        : '¿Desea modificar los datos de este texto..?'
    );
    this.mostrarModal(this.modalConfirmarElement);
  }

  confirmarGuardado(): void {
    this.cerrarModal(this.modalConfirmarElement);
    this.ejecutarGuardado();
  }

  cancelarConfirmacion(): void {
    this.cerrarModal(this.modalConfirmarElement);
  }

  ejecutarGuardado(): void {
    if (this.guardando()) return;

    const error = this.validarFormulario();
    if (error) {
      this.mostrarAviso('Datos incompletos', error, 'error');
      return;
    }

    const valores = this.textoForm.getRawValue();

    if (valores.code == null || valores.coda == null) return;

    const autores = this.autoresForm.controls
      .map(control => control.value)
      .filter((valor): valor is number => valor != null);

    const datos: TextoRequest = {
      titulo: valores.titulo.trim(),
      resumen: valores.resumen.trim() || null,
      isbn: valores.isbn.trim() || null,
      edicion: valores.edicion,
      fechapub: valores.fechapub || null,
      code: valores.code,
      coda: valores.coda,
      codtipos: this.tiposSeleccionados().map(item => item.tipo.codtipo),
      autores
    };

    const documentos = new Map<number, File>();

    for (const item of this.tiposSeleccionados()) {
      if (item.tipo.sw === 1 && item.archivo != null) {
        documentos.set(item.tipo.codtipo, item.archivo);
      }
    }

    this.guardando.set(true);

    if (this.modoFormulario() === 'nuevo') {
      this.textosService.crear(datos, documentos).subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrarModal(this.modalTextoElement);
          this.pagina.set(0);
          this.buscar();
          this.mostrarAviso(
            'Texto registrado',
            'El texto se registró correctamente.',
            'exito'
          );
        },
        error: (err: HttpErrorResponse) => {
          this.guardando.set(false);
          this.mostrarErrorSesion(err, 'No se pudo registrar el texto.');
        }
      });
      return;
    }

    const codt = this.textoEditando()?.codt;
    if (codt == null) {
      this.guardando.set(false);
      return;
    }

    this.textosService.actualizar(codt, datos, documentos).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal(this.modalTextoElement);
        this.buscar();
        this.mostrarAviso(
          'Datos actualizados',
          'Los datos del texto se modificaron correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar los datos del texto.');
      }
    });
  }

  abrirDetalle(texto: Texto): void {
    this.textoDetalle.set(texto);
    this.cargandoDetalle.set(true);
    this.mostrarModal(this.modalDetalleElement);

    this.textosService.obtener(texto.codt).subscribe({
      next: detalle => {
        this.textoDetalle.set(detalle);
        this.cargandoDetalle.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoDetalle.set(false);
        this.cerrarModal(this.modalDetalleElement);
        this.mostrarErrorSesion(err, 'No se pudo cargar el detalle del texto.');
      }
    });
  }

  cerrarModalDetalle(): void {
    this.cerrarModal(this.modalDetalleElement);
  }

  abrirConfirmarBaja(texto: Texto): void {
    this.accionEstado.set('baja');
    this.preguntaEstado.set('¿Seguro de dar de baja este texto?');
    this.textoEstado.set(texto);
    this.mostrarModal(this.modalEstadoElement);
  }

  abrirConfirmarHabilitar(texto: Texto): void {
    this.accionEstado.set('habilitar');
    this.preguntaEstado.set('¿Seguro de habilitar este texto?');
    this.textoEstado.set(texto);
    this.mostrarModal(this.modalEstadoElement);
  }

  confirmarEstado(): void {
    const texto = this.textoEstado();
    if (!texto || this.procesandoEstado()) return;

    if (this.accionEstado() === 'baja') {
      this.ejecutarBaja(texto);
    } else {
      this.ejecutarHabilitar(texto);
    }
  }

  private ejecutarBaja(texto: Texto): void {
    this.procesandoEstado.set(true);
    this.textosService.darDeBaja(texto.codt).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Baja registrada', 'El texto fue dado de baja correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja el texto.');
      }
    });
  }

  private ejecutarHabilitar(texto: Texto): void {
    this.procesandoEstado.set(true);
    this.textosService.habilitar(texto.codt).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Texto habilitado', 'El texto fue habilitado correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo habilitar el texto.');
      }
    });
  }

  nombresAutores(texto: Texto): string {
    if (!texto.autores || texto.autores.length === 0) return 'Sin autor';

    return texto.autores
      .map(autor =>
        [autor.nombre, autor.ap, autor.am]
          .filter(parte => parte != null && parte !== '')
          .join(' ')
      )
      .join(', ');
  }

  nombresTipos(texto: Texto): string {
    if (!texto.tipos || texto.tipos.length === 0) return 'Sin tipo';

    return texto.tipos.map(tipo => tipo.nombre).join(', ');
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'No registrada';

    const [anio, mes, dia] = fecha.split('-');
    if (!anio || !mes || !dia) return fecha;

    return `${dia}/${mes}/${anio}`;
  }

  mostrarAviso(titulo: string, mensaje: string, tipo: 'exito' | 'error'): void {
    this.avisoTitulo.set(titulo);
    this.avisoMensaje.set(mensaje);
    this.avisoTipo.set(tipo);
    this.mostrarModal(this.modalAvisoElement);
  }

  cerrarAviso(): void {
    this.cerrarModal(this.modalAvisoElement);
  }

  private validarFormulario(): string | null {
    if (this.textoForm.invalid) {
      return 'Complete los datos obligatorios del texto.';
    }

    const valores = this.textoForm.getRawValue();

    if (valores.code == null) return 'Seleccione una editorial.';
    if (valores.coda == null) return 'Seleccione un área.';

    const tipos = this.tiposSeleccionados();

    if (tipos.length === 0) {
      return 'Debe seleccionar al menos un tipo.';
    }

    const autores = this.autoresForm.controls
      .map(control => control.value)
      .filter((valor): valor is number => valor != null);

    if (autores.length === 0) {
      return 'Debe seleccionar al menos un autor.';
    }

    if (new Set(autores).size !== autores.length) {
      return 'No se puede repetir un autor.';
    }

    for (const item of tipos) {
      if (item.error) return item.error;

      if (item.tipo.sw === 1
        && item.archivo == null
        && (item.documento == null || item.documento === '')) {

        return `Debe adjuntar el documento digital del tipo ${item.tipo.nombre}.`;
      }

      if (item.tipo.sw !== 1 && item.archivo != null) {
        return `El tipo ${item.tipo.nombre} es impreso y no admite documento digital.`;
      }
    }

    return null;
  }

  private actualizarTipo(codtipo: number, actualizado: TipoSeleccionado): void {
    this.tiposSeleccionados.update(items =>
      items.map(item =>
        item.tipo.codtipo === codtipo ? actualizado : item
      )
    );
  }

  private agregarAutoresFaltantes(autores: Autor[]): void {
    const opciones = this.autoresOpciones();
    const faltantes = autores.filter(
      autor => !opciones.some(opcion => opcion.coda === autor.coda)
    );

    if (faltantes.length > 0) {
      this.autoresOpciones.set([...opciones, ...faltantes]);
    }
  }

  private cargarOpciones(): void {
    forkJoin({
      areas: this.areasService.listarOpciones(),
      editoriales: this.editorialesService.listarOpciones(),
      tipos: this.tiposService.listarOpciones(),
      autores: this.autoresService.listarOpciones()
    }).subscribe({
      next: ({ areas, editoriales, tipos, autores }) => {
        this.areas.set(areas);
        this.editoriales.set(editoriales);
        this.tipos.set(tipos);
        this.autoresOpciones.set(autores);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudieron cargar las opciones de textos.');
      }
    });
  }

  private valorSelect(event: Event): number | null {
    const valor = (event.target as HTMLSelectElement).value;
    return valor === '' ? null : Number(valor);
  }

  private mostrarErrorSesion(err: HttpErrorResponse, mensaje: string): void {
    if (err.status === 403) {
      this.mostrarAviso('Sin permiso', 'Tu rol no tiene permiso para usar esta pantalla.', 'error');
      this.router.navigate(['/']);
      return;
    }

    let detalle = mensaje;
    const cuerpo: unknown = err.error;

    if (typeof cuerpo === 'string' && cuerpo) {
      detalle = cuerpo;
    } else if (cuerpo && typeof cuerpo === 'object') {
      const problema = cuerpo as { detail?: unknown; message?: unknown };

      if (typeof problema.detail === 'string' && problema.detail) {
        detalle = problema.detail;
      } else if (typeof problema.message === 'string' && problema.message) {
        detalle = problema.message;
      }
    }

    this.mostrarAviso('Ocurrió un problema', detalle, 'error');
  }

  ngOnDestroy(): void {
    this.peticionListado++;
  }

  private mostrarModal(elemento?: ElementRef): void {
    this.modalService.mostrar(elemento);
  }

  cerrarModalEstado(): void {
    this.cerrarModal(this.modalEstadoElement);
  }

  private cerrarModal(elemento?: ElementRef): void {
    this.modalService.cerrar(elemento);
  }

  private normalizarRuta(ruta: string): string {
    const rutaSinBarraFinal = ruta.split('?')[0].replace(/\/+$/, '');
    return rutaSinBarraFinal || '/';
  }
}
