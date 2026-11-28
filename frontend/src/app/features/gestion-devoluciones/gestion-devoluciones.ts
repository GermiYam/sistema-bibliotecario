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
  ClasificacionDevolucion,
  EjemplarDevolucion,
  PrestamoDevolucion
} from '../../model/devolucion.interface';
import { DevolucionesService } from '../../services/devoluciones.service';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-gestion-devoluciones',
  standalone: true,
  templateUrl: './gestion-devoluciones.html',
  styleUrls: ['../gestion-crud.css', './gestion-devoluciones.css']
})
export class GestionDevoluciones implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly devolucionesService = inject(DevolucionesService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  private readonly TAMANO_PAGINA_PRESTAMOS = 15;
  private readonly TAMANO_PAGINA_DETALLE = 10;
  private peticionPrestamos = 0;
  private peticionDetalle = 0;
  private revalidarSeleccionDespuesDeGuardar = false;

  readonly nombreProceso = computed(() => {
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;

    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);

    return proceso?.nombre ?? 'Gestión Devoluciones';
  });

  filtroFechaInicio = signal('');
  filtroFechaFin = signal('');
  filtroEstudiante = signal('');
  textoNumeroPrestamo = signal('');
  numeroPrestamoAplicado = signal<number | null>(null);
  clasificacion = signal<ClasificacionDevolucion>('PRESTADOS');

  paginaPrestamos = signal(0);
  totalPaginasPrestamos = signal(0);
  prestamos = signal<PrestamoDevolucion[]>([]);
  cargandoPrestamos = signal(false);

  prestamoSeleccionado = signal<PrestamoDevolucion | null>(null);
  paginaDetalle = signal(0);
  totalPaginasDetalle = signal(0);
  detalle = signal<EjemplarDevolucion[]>([]);
  cargandoDetalle = signal(false);
  ejemplaresSeleccionados = signal<Set<number>>(new Set());

  guardandoDevolucion = signal(false);
  preguntaConfirmacion = signal('');
  avisoTitulo = signal('');
  avisoMensaje = signal('');
  avisoTipo = signal<'exito' | 'error'>('exito');

  readonly paginasPrestamosVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasPrestamos(), this.paginaPrestamos())
  );
  readonly paginasDetalleVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasDetalle(), this.paginaDetalle())
  );

  @ViewChild('modalConfirmacion') modalConfirmacionElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  constructor() {
    this.buscarPrestamos();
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

  buscarNumeroPrestamoAlPresionarEnter(event: Event): void {
    const valor = (event.target as HTMLInputElement).value.trim();
    this.textoNumeroPrestamo.set(valor);
    const numero = Number(valor);
    if (valor && (
      !/^\d+$/.test(valor)
      || !Number.isSafeInteger(numero)
      || numero <= 0
      || numero > 2147483647
    )) {
      this.mostrarAviso(
        'Número inválido',
        'Ingresa un número de préstamo entero mayor que cero.',
        'error'
      );
      return;
    }

    this.numeroPrestamoAplicado.set(valor ? numero : null);
    this.aplicarFiltros();
  }

  cambiarClasificacion(valor: ClasificacionDevolucion): void {
    if (this.clasificacion() === valor) return;
    this.clasificacion.set(valor);
    this.aplicarFiltros();
  }

  seleccionarPrestamo(prestamo: PrestamoDevolucion): void {
    if (this.prestamoSeleccionado()?.codp === prestamo.codp) return;
    this.prestamoSeleccionado.set(prestamo);
    this.paginaDetalle.set(0);
    this.ejemplaresSeleccionados.set(new Set());
    this.detalle.set([]);
    this.totalPaginasDetalle.set(0);
    this.buscarDetalle();
  }

  cambiarSeleccionEjemplar(ejemplar: EjemplarDevolucion, event: Event): void {
    if (
      ejemplar.estado !== 1
      || this.prestamoSeleccionado()?.estado !== 1
      || this.guardandoDevolucion()
    ) return;
    const marcado = (event.target as HTMLInputElement).checked;
    const codigos = new Set(this.ejemplaresSeleccionados());
    if (marcado) codigos.add(ejemplar.codinv);
    else codigos.delete(ejemplar.codinv);
    this.ejemplaresSeleccionados.set(codigos);
  }

  ejemplarMarcado(ejemplar: EjemplarDevolucion): boolean {
    return ejemplar.estado === 0
      || this.ejemplaresSeleccionados().has(ejemplar.codinv);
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

  irAPaginaDetalle(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasDetalle()
      || pagina === this.paginaDetalle()
    ) return;
    this.paginaDetalle.set(pagina);
    this.buscarDetalle();
  }

  pedirConfirmacionDevolucion(): void {
    const prestamo = this.prestamoSeleccionado();
    const cantidad = this.ejemplaresSeleccionados().size;
    if (!prestamo || cantidad === 0 || this.guardandoDevolucion()) return;

    this.preguntaConfirmacion.set(
      '¿Confirmas devolver '
      + cantidad
      + (cantidad === 1 ? ' ejemplar' : ' ejemplares')
      + ' del préstamo ' + prestamo.codp + '?'
    );
    this.modalService.mostrar(this.modalConfirmacionElement);
  }

  confirmarDevolucion(): void {
    const prestamo = this.prestamoSeleccionado();
    const codigosInventario = [...this.ejemplaresSeleccionados()];
    if (!prestamo || codigosInventario.length === 0 || this.guardandoDevolucion()) return;

    this.guardandoDevolucion.set(true);
    this.devolucionesService.guardar({
      codp: prestamo.codp,
      codigosInventario
    }).subscribe({
      next: respuesta => {
        this.guardandoDevolucion.set(false);
        this.modalService.cerrar(this.modalConfirmacionElement);
        this.ejemplaresSeleccionados.set(new Set());
        this.revalidarSeleccionDespuesDeGuardar = true;
        this.buscarPrestamos();
        this.mostrarAviso(
          'Devolución registrada',
          'Se registró la devolución ' + respuesta.codd + ' correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoDevolucion.set(false);
        this.modalService.cerrar(this.modalConfirmacionElement);
        this.mostrarErrorSesion(err, 'No se pudo registrar la devolución.');
      }
    });
  }

  cerrarConfirmacion(): void {
    if (this.guardandoDevolucion()) return;
    this.modalService.cerrar(this.modalConfirmacionElement);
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
    if (tipo === 1) return 'En Sala';
    if (tipo === 2) return 'Domicilio';
    return String(tipo);
  }

  ngOnDestroy(): void {
    this.peticionPrestamos++;
    this.peticionDetalle++;
  }

  private aplicarFiltros(): void {
    this.paginaPrestamos.set(0);
    this.limpiarSeleccion();
    this.buscarPrestamos();
  }

  private buscarPrestamos(): void {
    const generacion = ++this.peticionPrestamos;
    this.cargandoPrestamos.set(true);
    this.devolucionesService.listar(
      this.filtroFechaInicio(),
      this.filtroFechaFin(),
      this.filtroEstudiante(),
      this.numeroPrestamoAplicado(),
      this.clasificacion(),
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

        if (this.revalidarSeleccionDespuesDeGuardar) {
          this.revalidarSeleccionDespuesDeGuardar = false;
          const seleccionado = this.prestamoSeleccionado();
          if (!seleccionado) return;
          const actualizado = respuesta.contenido.find(
            prestamo => prestamo.codp === seleccionado.codp
          );
          if (!actualizado) {
            this.limpiarSeleccion();
          } else {
            this.prestamoSeleccionado.set(actualizado);
            this.buscarDetalle();
          }
        }
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionPrestamos) return;
        this.prestamos.set([]);
        this.totalPaginasPrestamos.set(0);
        this.cargandoPrestamos.set(false);
        this.revalidarSeleccionDespuesDeGuardar = false;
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
    this.devolucionesService.detalle(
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

  private limpiarSeleccion(): void {
    this.prestamoSeleccionado.set(null);
    this.ejemplaresSeleccionados.set(new Set());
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
