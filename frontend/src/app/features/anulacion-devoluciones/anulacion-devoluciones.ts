import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ModalService } from '../../core/modal.service';
import {
  DevolucionAnulacion,
  EjemplarDevolucionAnulacion,
  FiltroEstadoAnulacion
} from '../../model/anulacion-devolucion.interface';
import { AnulacionDevolucionesService } from '../../services/anulacion-devoluciones.service';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-anulacion-devoluciones',
  standalone: true,
  templateUrl: './anulacion-devoluciones.html',
  styleUrls: ['../gestion-crud.css', './anulacion-devoluciones.css']
})
export class AnulacionDevoluciones implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly anulacionService = inject(AnulacionDevolucionesService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  private readonly TAMANO_PAGINA_DEVOLUCIONES = 15;
  private readonly TAMANO_PAGINA_DETALLE = 10;
  private peticionDevoluciones = 0;
  private peticionDetalle = 0;
  private revalidarSeleccionLuegoDeAnular = false;

  readonly nombreProceso = computed(() => {
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;
    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);
    return proceso?.nombre ?? 'Anulación de Devoluciones';
  });

  filtroFechaInicio = signal('');
  filtroFechaFin = signal('');
  filtroEstudiante = signal('');
  filtroEstado = signal<FiltroEstadoAnulacion>('1');

  paginaDevoluciones = signal(0);
  totalPaginasDevoluciones = signal(0);
  devoluciones = signal<DevolucionAnulacion[]>([]);
  cargandoDevoluciones = signal(false);

  devolucionSeleccionada = signal<DevolucionAnulacion | null>(null);
  paginaDetalle = signal(0);
  totalPaginasDetalle = signal(0);
  detalle = signal<EjemplarDevolucionAnulacion[]>([]);
  cargandoDetalle = signal(false);

  devolucionAAnular = signal<DevolucionAnulacion | null>(null);
  preguntaAnulacion = signal('');
  procesandoAnulacion = signal(false);
  avisoTitulo = signal('');
  avisoMensaje = signal('');
  avisoTipo = signal<'exito' | 'error'>('exito');

  readonly paginasDevolucionesVisibles = computed(() =>
    this.calcularPaginas(
      this.totalPaginasDevoluciones(),
      this.paginaDevoluciones()
    )
  );
  readonly paginasDetalleVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasDetalle(), this.paginaDetalle())
  );

  @ViewChild('modalAnulacion') modalAnulacionElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  constructor() {
    this.buscarDevoluciones();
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

  cambiarEstado(estado: FiltroEstadoAnulacion): void {
    if (this.filtroEstado() === estado) return;
    this.filtroEstado.set(estado);
    this.aplicarFiltros();
  }

  seleccionarDevolucion(devolucion: DevolucionAnulacion): void {
    if (this.devolucionSeleccionada()?.codd === devolucion.codd) return;
    this.devolucionSeleccionada.set(devolucion);
    this.paginaDetalle.set(0);
    this.detalle.set([]);
    this.totalPaginasDetalle.set(0);
    this.buscarDetalle();
  }

  solicitarAnulacion(devolucion: DevolucionAnulacion): void {
    if (devolucion.estado !== 1 || devolucion.tienePrestamoPosterior) return;
    this.devolucionAAnular.set(devolucion);
    this.preguntaAnulacion.set(
      '¿Seguro de anular la devolución ' + devolucion.codd
      + '? Sus ejemplares volverán a estar pendientes de devolución.'
    );
    this.modalService.mostrar(this.modalAnulacionElement);
  }

  confirmarAnulacion(): void {
    const devolucion = this.devolucionAAnular();
    if (!devolucion || this.procesandoAnulacion()) return;

    this.procesandoAnulacion.set(true);
    this.anulacionService.anular(devolucion.codd).subscribe({
      next: () => {
        this.procesandoAnulacion.set(false);
        this.modalService.cerrar(this.modalAnulacionElement);
        this.devolucionAAnular.set(null);
        this.revalidarSeleccionLuegoDeAnular = true;
        this.buscarDevoluciones();
        this.mostrarAviso(
          'Devolución anulada',
          'La devolución fue anulada. Sus ejemplares quedaron pendientes de devolución.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoAnulacion.set(false);
        this.modalService.cerrar(this.modalAnulacionElement);
        this.devolucionAAnular.set(null);
        this.mostrarErrorSesion(err, 'No se pudo anular la devolución.');
      }
    });
  }

  cerrarConfirmacionAnulacion(): void {
    if (this.procesandoAnulacion()) return;
    this.modalService.cerrar(this.modalAnulacionElement);
    this.devolucionAAnular.set(null);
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

  irAPaginaDevoluciones(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasDevoluciones()
      || pagina === this.paginaDevoluciones()
    ) return;
    this.paginaDevoluciones.set(pagina);
    this.buscarDevoluciones();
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

  esUltimaPaginaDevoluciones(): boolean {
    return this.totalPaginasDevoluciones() === 0
      || this.paginaDevoluciones() >= this.totalPaginasDevoluciones() - 1;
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

  ngOnDestroy(): void {
    this.peticionDevoluciones++;
    this.peticionDetalle++;
  }

  private aplicarFiltros(): void {
    this.paginaDevoluciones.set(0);
    this.devolucionSeleccionada.set(null);
    this.limpiarDetalle();
    this.buscarDevoluciones();
  }

  private buscarDevoluciones(): void {
    const generacion = ++this.peticionDevoluciones;
    this.cargandoDevoluciones.set(true);
    this.anulacionService.listar(
      this.filtroFechaInicio(),
      this.filtroFechaFin(),
      this.filtroEstudiante(),
      this.filtroEstado(),
      this.paginaDevoluciones(),
      this.TAMANO_PAGINA_DEVOLUCIONES
    ).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionDevoluciones) return;
        if (
          respuesta.totalPaginas > 0
          && this.paginaDevoluciones() >= respuesta.totalPaginas
        ) {
          this.paginaDevoluciones.set(respuesta.totalPaginas - 1);
          this.buscarDevoluciones();
          return;
        }
        if (
          respuesta.totalPaginas === 0
          && this.paginaDevoluciones() !== 0
        ) {
          this.paginaDevoluciones.set(0);
          this.buscarDevoluciones();
          return;
        }

        this.devoluciones.set(respuesta.contenido);
        this.totalPaginasDevoluciones.set(respuesta.totalPaginas);
        this.paginaDevoluciones.set(respuesta.paginaActual);
        this.cargandoDevoluciones.set(false);

        if (this.revalidarSeleccionLuegoDeAnular) {
          this.revalidarSeleccionLuegoDeAnular = false;
          const seleccionada = this.devolucionSeleccionada();
          if (!seleccionada) return;
          const actualizada = respuesta.contenido.find(
            devolucion => devolucion.codd === seleccionada.codd
          );
          if (!actualizada) {
            this.devolucionSeleccionada.set(null);
            this.limpiarDetalle();
          } else {
            this.devolucionSeleccionada.set(actualizada);
            this.buscarDetalle();
          }
        }
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionDevoluciones) return;
        this.devoluciones.set([]);
        this.totalPaginasDevoluciones.set(0);
        this.cargandoDevoluciones.set(false);
        this.revalidarSeleccionLuegoDeAnular = false;
        this.mostrarErrorSesion(
          err,
          'No se pudieron cargar las devoluciones.'
        );
      }
    });
  }

  private buscarDetalle(): void {
    const devolucion = this.devolucionSeleccionada();
    if (!devolucion) {
      this.limpiarDetalle();
      return;
    }

    const generacion = ++this.peticionDetalle;
    this.cargandoDetalle.set(true);
    this.anulacionService.detalle(
      devolucion.codd,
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
        this.mostrarErrorSesion(
          err,
          'No se pudo cargar el detalle de la devolución.'
        );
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
      } else if (
        typeof errorProblema.message === 'string'
        && errorProblema.message
      ) {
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
