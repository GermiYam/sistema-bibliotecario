import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import {
  EjemplarDisponiblePrestamo,
  EstudiantePrestamo,
  FiltroEstadoPrestamo,
  Prestamo,
  PrestamoComprobante,
  PrestamoCrearRequest,
  PrestamoDetalle
} from '../../model/prestamo.interface';
import { MenuService } from '../../services/menu.service';
import { PrestamosService } from '../../services/prestamos.service';

@Component({
  selector: 'app-gestion-prestamos',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-prestamos.html',
  styleUrls: ['../gestion-crud.css', './gestion-prestamos.css']
})
export class GestionPrestamos implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly prestamosService = inject(PrestamosService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  private readonly TAMANO_PAGINA_PRESTAMOS = 15;
  private readonly TAMANO_PAGINA_DETALLE = 10;
  readonly TIPO_EN_SALA = 1;
  readonly TIPO_DOMICILIO = 2;
  private peticionPrestamos = 0;
  private peticionDetalle = 0;
  private peticionComprobante = 0;

  readonly nombreProceso = computed(() => {
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;

    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);

    return proceso?.nombre ?? 'Gestión Préstamos de Ejemplares';
  });

  filtroFechaInicio = signal<string>('');
  filtroFechaFin = signal<string>('');
  filtroEstudiante = signal<string>('');
  filtroEstado = signal<FiltroEstadoPrestamo>('1');

  paginaPrestamos = signal<number>(0);
  totalPaginasPrestamos = signal<number>(0);
  prestamos = signal<Prestamo[]>([]);
  cargandoPrestamos = signal<boolean>(false);

  prestamoSeleccionado = signal<Prestamo | null>(null);
  paginaDetalle = signal<number>(0);
  totalPaginasDetalle = signal<number>(0);
  detalle = signal<PrestamoDetalle[]>([]);
  cargandoDetalle = signal<boolean>(false);

  fechaActual = signal<string>('');
  estudiantesDisponibles = signal<EstudiantePrestamo[]>([]);
  ejemplaresDisponibles = signal<EjemplarDisponiblePrestamo[]>([]);
  cargandoOpcionesNuevo = signal<boolean>(false);
  guardandoNuevo = signal<boolean>(false);
  preguntaConfirmacionNuevo = signal<string>('');

  readonly formularioNuevo = new FormGroup({
    fini: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    ffin: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required]
    }),
    tipoPres: new FormControl<number | null>(null, {
      validators: [Validators.required]
    }),
    ci: new FormControl<number | null>(null, {
      validators: [Validators.required]
    }),
    codigosInventario: new FormArray<FormControl<number | null>>([
      new FormControl<number | null>(null, {
        validators: [Validators.required]
      })
    ])
  });

  prestamoBaja = signal<Prestamo | null>(null);
  preguntaBaja = signal<string>('');
  procesandoBaja = signal<boolean>(false);

  comprobante = signal<PrestamoComprobante | null>(null);
  avisoTitulo = signal<string>('');
  avisoMensaje = signal<string>('');
  avisoTipo = signal<'exito' | 'error'>('exito');

  readonly paginasPrestamosVisibles = computed(() =>
    this.calcularPaginas(
      this.totalPaginasPrestamos(),
      this.paginaPrestamos()
    )
  );

  readonly paginasDetalleVisibles = computed(() =>
    this.calcularPaginas(
      this.totalPaginasDetalle(),
      this.paginaDetalle()
    )
  );

  @ViewChild('modalFormulario') modalFormularioElement!: ElementRef;
  @ViewChild('modalConfirmacionNuevo') modalConfirmacionNuevoElement!: ElementRef;
  @ViewChild('modalBaja') modalBajaElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;
  @ViewChild('modalComprobante') modalComprobanteElement!: ElementRef;

  constructor() {
    this.buscarPrestamos();
  }

  get codigosInventario(): FormArray<FormControl<number | null>> {
    return this.formularioNuevo.controls.codigosInventario;
  }

  abrirNuevo(): void {
    this.limpiarFormularioNuevo();
    this.fechaActual.set(this.fechaActualBolivia());
    this.cargandoOpcionesNuevo.set(true);

    forkJoin({
      estudiantes: this.prestamosService.listarEstudiantes(),
      ejemplares: this.prestamosService.listarEjemplaresDisponibles()
    }).subscribe({
      next: ({ estudiantes, ejemplares }) => {
        this.estudiantesDisponibles.set(estudiantes);
        this.ejemplaresDisponibles.set(ejemplares);
        this.cargandoOpcionesNuevo.set(false);
        this.modalService.mostrar(this.modalFormularioElement);
      },
      error: (err: HttpErrorResponse) => {
        this.cargandoOpcionesNuevo.set(false);
        this.mostrarErrorSesion(
          err,
          'No se pudieron cargar los estudiantes y ejemplares libres.'
        );
      }
    });
  }

  cerrarModalFormulario(): void {
    this.modalService.cerrar(this.modalFormularioElement);
  }

  agregarFilaEjemplar(): void {
    const usados = new Set(
      this.codigosInventario.controls
        .map(control => control.value)
        .filter((codinv): codinv is number => codinv !== null)
    );
    const quedaDisponible = this.ejemplaresDisponibles()
      .some(ejemplar => !usados.has(ejemplar.codinv));

    if (!quedaDisponible) {
      this.mostrarAviso(
        'Sin más ejemplares',
        'No hay más ejemplares libres para agregar a este préstamo.',
        'error'
      );
      return;
    }

    this.codigosInventario.push(
      new FormControl<number | null>(null, {
        validators: [Validators.required]
      })
    );
  }

  eliminarFilaEjemplar(indice: number): void {
    if (this.codigosInventario.length <= 1) return;
    this.codigosInventario.removeAt(indice);
  }

  opcionesEjemplaresParaFila(indice: number): EjemplarDisponiblePrestamo[] {
    const seleccionado = this.codigosInventario.at(indice)?.value ?? null;
    const usadosEnOtrasFilas = new Set(
      this.codigosInventario.controls
        .filter((_, indiceControl) => indiceControl !== indice)
        .map(control => control.value)
        .filter((codinv): codinv is number => codinv !== null)
    );

    return this.ejemplaresDisponibles().filter(
      ejemplar => !usadosEnOtrasFilas.has(ejemplar.codinv)
        || ejemplar.codinv === seleccionado
    );
  }

  ejemplarSeleccionado(indice: number): EjemplarDisponiblePrestamo | null {
    const codinv = this.codigosInventario.at(indice)?.value;
    if (codinv == null) return null;
    return this.ejemplaresDisponibles()
      .find(ejemplar => ejemplar.codinv === codinv) ?? null;
  }

  nombreCompletoEstudiante(estudiante: EstudiantePrestamo): string {
    const apellidos = [estudiante.ap, estudiante.am]
      .filter(apellido => apellido && apellido.trim() !== '')
      .join(' ');
    const nombre = (estudiante.nombre ?? '').trim();
    return apellidos ? apellidos + ', ' + nombre : nombre;
  }

  seleccionarTipoPrestamo(tipo: number): void {
    this.formularioNuevo.controls.tipoPres.setValue(tipo);
    this.formularioNuevo.controls.tipoPres.markAsTouched();
  }

  pedirConfirmacionNuevo(): void {
    this.formularioNuevo.markAllAsTouched();
    if (this.formularioNuevo.invalid) return;

    this.fechaActual.set(this.fechaActualBolivia());
    const { fini, ffin, ci, tipoPres } = this.formularioNuevo.controls;
    if (fini.value > ffin.value) {
      this.mostrarAviso(
        'Fechas no válidas',
        'La fecha de inicio no puede ser posterior a la fecha fin.',
        'error'
      );
      return;
    }

    const codigos = this.codigosInventario.controls
      .map(control => control.value)
      .filter((codinv): codinv is number => codinv !== null);
    if (codigos.length !== this.codigosInventario.length || codigos.length === 0) {
      return;
    }
    if (new Set(codigos).size !== codigos.length) {
      this.mostrarAviso(
        'Ejemplar repetido',
        'Selecciona cada ejemplar una sola vez.',
        'error'
      );
      return;
    }

    const estudiante = this.estudiantesDisponibles()
      .find(opcion => opcion.ci === ci.value);
    if (!estudiante || tipoPres.value == null) return;

    this.preguntaConfirmacionNuevo.set(
      '¿Confirma registrar el préstamo para '
      + this.nombreCompletoEstudiante(estudiante)
      + ' con ' + codigos.length
      + (codigos.length === 1 ? ' ejemplar?' : ' ejemplares?')
    );
    this.modalService.mostrar(this.modalConfirmacionNuevoElement);
  }

  cerrarConfirmacionNuevo(): void {
    this.modalService.cerrar(this.modalConfirmacionNuevoElement);
  }

  confirmarCreacionNuevo(): void {
    if (this.guardandoNuevo()) return;

    const { fini, ffin, ci, tipoPres } = this.formularioNuevo.controls;
    const ciSeleccionado = ci.value;
    const tipoSeleccionado = tipoPres.value;
    const codigosInventario = this.codigosInventario.controls
      .map(control => control.value)
      .filter((codinv): codinv is number => codinv !== null);
    if (
      this.formularioNuevo.invalid
      || fini.value > ffin.value
      || ciSeleccionado == null
      || tipoSeleccionado == null
      || codigosInventario.length !== this.codigosInventario.length
      || codigosInventario.length === 0
    ) return;

    const solicitud: PrestamoCrearRequest = {
      fini: fini.value,
      ffin: ffin.value,
      ci: ciSeleccionado,
      tipoPres: tipoSeleccionado,
      codigosInventario
    };

    this.guardandoNuevo.set(true);
    this.prestamosService.crear(solicitud).subscribe({
      next: respuesta => {
        this.guardandoNuevo.set(false);
        this.modalService.cerrar(this.modalConfirmacionNuevoElement);
        this.modalService.cerrar(this.modalFormularioElement);
        this.limpiarFormularioNuevo();
        this.paginaPrestamos.set(0);
        this.quitarSeleccion();
        this.buscarPrestamos();
        this.mostrarAviso(
          'Préstamo registrado',
          'El préstamo ' + respuesta.codp + ' se registró correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoNuevo.set(false);
        this.modalService.cerrar(this.modalConfirmacionNuevoElement);
        this.mostrarErrorSesion(err, 'No se pudo registrar el préstamo.');
      }
    });
  }

  cambiarFechaInicio(event: Event): void {
    this.filtroFechaInicio.set((event.target as HTMLInputElement).value);
    this.aplicarFiltros();
  }

  cambiarFechaFin(event: Event): void {
    this.filtroFechaFin.set((event.target as HTMLInputElement).value);
    this.aplicarFiltros();
  }

  buscarEstudianteAlPresionarEnter(event: Event): void {
    this.filtroEstudiante.set((event.target as HTMLInputElement).value);
    this.aplicarFiltros();
  }

  cambiarEstado(estado: FiltroEstadoPrestamo): void {
    if (this.filtroEstado() === estado) return;
    this.filtroEstado.set(estado);
    this.aplicarFiltros();
  }

  irAPaginaPrestamos(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasPrestamos()
      || pagina === this.paginaPrestamos()
    ) return;

    this.paginaPrestamos.set(pagina);
    this.buscarPrestamos();
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    if (this.prestamoSeleccionado()?.codp === prestamo.codp) return;

    this.prestamoSeleccionado.set(prestamo);
    this.paginaDetalle.set(0);
    this.detalle.set([]);
    this.totalPaginasDetalle.set(0);
    this.buscarDetalle();
  }

  irAPaginaDetalle(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasDetalle()
      || pagina === this.paginaDetalle()
    ) return;

    this.paginaDetalle.set(pagina);
    this.buscarDetalle();
  }

  solicitarBaja(prestamo: Prestamo): void {
    if (prestamo.estado !== 1) return;

    if (prestamo.tienePendiente) {
      this.mostrarAviso(
        'Préstamo pendiente',
        'No se puede dar de baja el préstamo mientras tenga ejemplares pendientes de devolución.',
        'error'
      );
      return;
    }

    this.prestamoBaja.set(prestamo);
    this.preguntaBaja.set(
      '¿Seguro de dar de baja el préstamo ' + prestamo.codp + '?'
    );
    this.modalService.mostrar(this.modalBajaElement);
  }

  confirmarBaja(): void {
    const prestamo = this.prestamoBaja();
    if (!prestamo || this.procesandoBaja()) return;

    this.procesandoBaja.set(true);
    this.prestamosService.darDeBaja(prestamo.codp).subscribe({
      next: () => {
        this.procesandoBaja.set(false);
        this.modalService.cerrar(this.modalBajaElement);
        this.prestamoBaja.set(null);
        this.quitarSeleccion();
        this.buscarPrestamos();
        this.mostrarAviso(
          'Baja registrada',
          'El préstamo fue dado de baja correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoBaja.set(false);
        this.modalService.cerrar(this.modalBajaElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja el préstamo.');
      }
    });
  }

  cerrarModalBaja(): void {
    this.modalService.cerrar(this.modalBajaElement);
    this.prestamoBaja.set(null);
  }

  abrirComprobante(prestamo: Prestamo): void {
    const generacion = ++this.peticionComprobante;
    this.prestamosService.comprobante(prestamo.codp).subscribe({
      next: comprobante => {
        if (generacion !== this.peticionComprobante) return;
        this.comprobante.set(comprobante);
        this.modalService.mostrar(this.modalComprobanteElement);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionComprobante) return;
        this.mostrarErrorSesion(err, 'No se pudo cargar el comprobante del préstamo.');
      }
    });
  }

  imprimirComprobante(): void {
    window.print();
  }

  cerrarComprobante(): void {
    this.modalService.cerrar(this.modalComprobanteElement);
    this.comprobante.set(null);
  }

  mostrarAviso(
    titulo: string,
    mensaje: string,
    tipo: 'exito' | 'error'
  ): void {
    this.avisoTitulo.set(titulo);
    this.avisoMensaje.set(mensaje);
    this.avisoTipo.set(tipo);
    this.modalService.mostrar(this.modalAvisoElement);
  }

  cerrarAviso(): void {
    this.modalService.cerrar(this.modalAvisoElement);
  }

  esUltimaPaginaPrestamos(): boolean {
    return this.totalPaginasPrestamos() === 0
      || this.paginaPrestamos() >= this.totalPaginasPrestamos() - 1;
  }

  esUltimaPaginaDetalle(): boolean {
    return this.totalPaginasDetalle() === 0
      || this.paginaDetalle() >= this.totalPaginasDetalle() - 1;
  }

  formatearFecha(fecha: string | null | undefined): string {
    if (!fecha) return '-';
    const partes = fecha.slice(0, 10).split('-');
    if (partes.length !== 3) return fecha;
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }

  etiquetaTipoPrestamo(tipo: number): string {
    if (tipo === this.TIPO_EN_SALA) return 'En Sala';
    if (tipo === this.TIPO_DOMICILIO) return 'Domicilio';
    return String(tipo);
  }

  ngOnDestroy(): void {
    this.peticionPrestamos++;
    this.peticionDetalle++;
    this.peticionComprobante++;
  }

  private limpiarFormularioNuevo(): void {
    this.formularioNuevo.controls.fini.reset('');
    this.formularioNuevo.controls.ffin.reset('');
    this.formularioNuevo.controls.tipoPres.reset(null);
    this.formularioNuevo.controls.ci.reset(null);
    this.codigosInventario.clear();
    this.codigosInventario.push(
      new FormControl<number | null>(null, {
        validators: [Validators.required]
      })
    );
    this.formularioNuevo.markAsPristine();
    this.formularioNuevo.markAsUntouched();
    this.guardandoNuevo.set(false);
  }

  private fechaActualBolivia(): string {
    const partes = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/La_Paz',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const valor = (tipo: string) =>
      partes.find(parte => parte.type === tipo)?.value ?? '';

    return valor('year') + '-' + valor('month') + '-' + valor('day');
  }

  private aplicarFiltros(): void {
    this.paginaPrestamos.set(0);
    this.quitarSeleccion();
    this.buscarPrestamos();
  }

  private buscarPrestamos(): void {
    const generacion = ++this.peticionPrestamos;
    this.cargandoPrestamos.set(true);

    this.prestamosService.listar(
      this.filtroFechaInicio(),
      this.filtroFechaFin(),
      this.filtroEstudiante(),
      this.filtroEstado(),
      this.paginaPrestamos(),
      this.TAMANO_PAGINA_PRESTAMOS
    ).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionPrestamos) return;

        if (
          respuesta.totalPaginas > 0
          && this.paginaPrestamos() >= respuesta.totalPaginas
        ) {
          this.paginaPrestamos.set(respuesta.totalPaginas - 1);
          this.buscarPrestamos();
          return;
        }

        if (respuesta.totalPaginas === 0 && this.paginaPrestamos() !== 0) {
          this.paginaPrestamos.set(0);
          this.buscarPrestamos();
          return;
        }

        this.prestamos.set(respuesta.contenido);
        this.totalPaginasPrestamos.set(respuesta.totalPaginas);
        this.paginaPrestamos.set(respuesta.paginaActual);
        this.cargandoPrestamos.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionPrestamos) return;
        this.prestamos.set([]);
        this.totalPaginasPrestamos.set(0);
        this.cargandoPrestamos.set(false);
        this.mostrarErrorSesion(err, 'No se pudieron cargar los préstamos.');
      }
    });
  }

  private buscarDetalle(): void {
    const prestamo = this.prestamoSeleccionado();
    if (!prestamo) {
      this.limpiarDetalle();
      return;
    }

    const generacion = ++this.peticionDetalle;
    this.cargandoDetalle.set(true);
    this.prestamosService.detalle(
      prestamo.codp,
      this.paginaDetalle(),
      this.TAMANO_PAGINA_DETALLE
    ).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionDetalle) return;

        if (
          respuesta.totalPaginas > 0
          && this.paginaDetalle() >= respuesta.totalPaginas
        ) {
          this.paginaDetalle.set(respuesta.totalPaginas - 1);
          this.buscarDetalle();
          return;
        }

        this.detalle.set(respuesta.contenido);
        this.totalPaginasDetalle.set(respuesta.totalPaginas);
        this.paginaDetalle.set(respuesta.paginaActual);
        this.cargandoDetalle.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionDetalle) return;
        this.detalle.set([]);
        this.totalPaginasDetalle.set(0);
        this.cargandoDetalle.set(false);
        this.mostrarErrorSesion(err, 'No se pudo cargar el detalle del préstamo.');
      }
    });
  }

  private limpiarDetalle(): void {
    this.peticionDetalle++;
    this.detalle.set([]);
    this.totalPaginasDetalle.set(0);
    this.paginaDetalle.set(0);
    this.cargandoDetalle.set(false);
  }

  private quitarSeleccion(): void {
    this.prestamoSeleccionado.set(null);
    this.limpiarDetalle();
  }

  private calcularPaginas(total: number, actual: number): number[] {
    if (total <= 0) return [];
    const inicio = Math.min(Math.max(actual - 2, 0), Math.max(total - 5, 0));
    const paginas: number[] = [];
    for (let pagina = inicio; pagina < Math.min(inicio + 5, total); pagina++) {
      paginas.push(pagina);
    }
    return paginas;
  }

  private mostrarErrorSesion(err: HttpErrorResponse, mensaje: string): void {
    if (err.status === 403) {
      this.mostrarAviso(
        'Sin permiso',
        'Tu rol no tiene permiso para usar esta pantalla.',
        'error'
      );
      this.router.navigate(['/']);
      return;
    }

    let detalle = mensaje;
    let problema: unknown = err.error;
    if (typeof err.error === 'string' && err.error) {
      try {
        problema = JSON.parse(err.error);
      } catch {
        detalle = err.error;
      }
    }

    if (problema && typeof problema === 'object') {
      const errorProblema = problema as { detail?: unknown; message?: unknown };
      if (typeof errorProblema.detail === 'string' && errorProblema.detail) {
        detalle = errorProblema.detail;
      } else if (typeof errorProblema.message === 'string' && errorProblema.message) {
        detalle = errorProblema.message;
      }
    }

    this.mostrarAviso('Ocurrió un problema', detalle, 'error');
  }

  private normalizarRuta(ruta: string): string {
    const rutaSinBarraFinal = ruta.split('?')[0].replace(/\/+$/, '');
    return rutaSinBarraFinal || '/';
  }
}
