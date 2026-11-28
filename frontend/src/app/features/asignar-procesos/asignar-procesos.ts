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
  FiltroAsignacionProceso,
  MenuAsignacionProceso,
  ProcesoAsignacionMenu
} from '../../model/asignacion-procesos.interface';
import { AsignacionProcesosService } from '../../services/asignacion-procesos.service';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-asignar-procesos',
  standalone: true,
  templateUrl: './asignar-procesos.html',
  styleUrls: ['../gestion-crud.css', './asignar-procesos.css']
})
export class AsignarProcesos implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly asignacionService = inject(AsignacionProcesosService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  private readonly TAMANO_PAGINA = 10;
  private peticionMenus = 0;
  private peticionProcesos = 0;

  readonly nombreProceso = computed(() => {
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;
    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);
    return proceso?.nombre ?? 'Asignar Procesos a un Menú';
  });

  filtroMenus = signal('');
  filtroProcesos = signal('');
  filtroAsignacion = signal<FiltroAsignacionProceso>('TODOS');

  menus = signal<MenuAsignacionProceso[]>([]);
  menuSeleccionado = signal<MenuAsignacionProceso | null>(null);
  paginaMenus = signal(0);
  totalPaginasMenus = signal(0);
  cargandoMenus = signal(false);

  procesos = signal<ProcesoAsignacionMenu[]>([]);
  paginaProcesos = signal(0);
  totalPaginasProcesos = signal(0);
  cargandoProcesos = signal(false);
  procesandoCodigos = signal<Set<number>>(new Set());

  avisoTitulo = signal('');
  avisoMensaje = signal('');

  readonly paginasMenusVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasMenus(), this.paginaMenus())
  );
  readonly paginasProcesosVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasProcesos(), this.paginaProcesos())
  );

  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  constructor() {
    this.buscarMenus();
  }

  buscarMenusAlPresionarEnter(event: Event): void {
    this.filtroMenus.set((event.target as HTMLInputElement).value);
    this.paginaMenus.set(0);
    this.menuSeleccionado.set(null);
    this.limpiarProcesos();
    this.buscarMenus();
  }

  buscarProcesosAlPresionarEnter(event: Event): void {
    this.filtroProcesos.set((event.target as HTMLInputElement).value);
    this.paginaProcesos.set(0);
    this.buscarProcesos();
  }

  cambiarFiltroAsignacion(filtro: FiltroAsignacionProceso): void {
    if (this.filtroAsignacion() === filtro) return;
    this.filtroAsignacion.set(filtro);
    this.paginaProcesos.set(0);
    this.buscarProcesos();
  }

  seleccionarMenu(menu: MenuAsignacionProceso): void {
    if (this.menuSeleccionado()?.codm === menu.codm) return;
    this.menuSeleccionado.set(menu);
    this.paginaProcesos.set(0);
    this.limpiarProcesos();
    this.buscarProcesos();
  }

  cambiarAsignacion(proceso: ProcesoAsignacionMenu, event: Event): void {
    const menu = this.menuSeleccionado();
    if (!menu || this.estaProcesando(proceso.codp)) return;

    const asignado = (event.target as HTMLInputElement).checked;
    this.procesos.update(procesos => procesos.map(item =>
      item.codp === proceso.codp ? { ...item, asignado } : item
    ));
    this.procesandoCodigos.update(codigos => {
      const actualizados = new Set(codigos);
      actualizados.add(proceso.codp);
      return actualizados;
    });

    const solicitud = asignado
      ? this.asignacionService.asignar(menu.codm, proceso.codp)
      : this.asignacionService.quitar(menu.codm, proceso.codp);

    solicitud.subscribe({
      next: () => {
        this.quitarProcesando(proceso.codp);
        this.buscarProcesos();
      },
      error: (err: HttpErrorResponse) => {
        this.quitarProcesando(proceso.codp);
        this.mostrarErrorSesion(
          err,
          asignado
            ? 'No se pudo asignar el proceso al menú.'
            : 'No se pudo quitar el proceso del menú.'
        );
        this.buscarProcesos();
      }
    });
  }

  estaProcesando(codp: number): boolean {
    return this.procesandoCodigos().has(codp);
  }

  irAPaginaMenus(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasMenus()
      || pagina === this.paginaMenus()
    ) return;
    this.paginaMenus.set(pagina);
    this.menuSeleccionado.set(null);
    this.limpiarProcesos();
    this.buscarMenus();
  }

  irAPaginaProcesos(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasProcesos()
      || pagina === this.paginaProcesos()
    ) return;
    this.paginaProcesos.set(pagina);
    this.buscarProcesos();
  }

  esUltimaPaginaMenus(): boolean {
    return this.totalPaginasMenus() === 0
      || this.paginaMenus() >= this.totalPaginasMenus() - 1;
  }

  esUltimaPaginaProcesos(): boolean {
    return this.totalPaginasProcesos() === 0
      || this.paginaProcesos() >= this.totalPaginasProcesos() - 1;
  }

  mostrarAviso(titulo: string, mensaje: string): void {
    this.avisoTitulo.set(titulo);
    this.avisoMensaje.set(mensaje);
    this.modalService.mostrar(this.modalAvisoElement);
  }

  cerrarAviso(): void {
    this.modalService.cerrar(this.modalAvisoElement);
  }

  ngOnDestroy(): void {
    this.peticionMenus++;
    this.peticionProcesos++;
  }

  private buscarMenus(): void {
    const generacion = ++this.peticionMenus;
    this.cargandoMenus.set(true);
    this.asignacionService.listarMenus(
      this.filtroMenus(),
      this.paginaMenus(),
      this.TAMANO_PAGINA
    ).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionMenus) return;
        if (
          respuesta.totalPaginas > 0
          && this.paginaMenus() >= respuesta.totalPaginas
        ) {
          this.paginaMenus.set(respuesta.totalPaginas - 1);
          this.buscarMenus();
          return;
        }
        if (respuesta.totalPaginas === 0 && this.paginaMenus() !== 0) {
          this.paginaMenus.set(0);
          this.buscarMenus();
          return;
        }

        this.menus.set(respuesta.contenido);
        this.totalPaginasMenus.set(respuesta.totalPaginas);
        this.paginaMenus.set(respuesta.paginaActual);
        this.cargandoMenus.set(false);

        const seleccionActual = this.menuSeleccionado();
        const sigueVisible = seleccionActual
          ? respuesta.contenido.find(menu => menu.codm === seleccionActual.codm)
          : null;
        const menu = sigueVisible ?? respuesta.contenido[0] ?? null;
        if (menu) this.seleccionarMenu(menu);
        else {
          this.menuSeleccionado.set(null);
          this.limpiarProcesos();
        }
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionMenus) return;
        this.menus.set([]);
        this.totalPaginasMenus.set(0);
        this.cargandoMenus.set(false);
        this.menuSeleccionado.set(null);
        this.limpiarProcesos();
        this.mostrarErrorSesion(err, 'No se pudo cargar la lista de menús.');
      }
    });
  }

  private buscarProcesos(): void {
    const menu = this.menuSeleccionado();
    if (!menu) {
      this.limpiarProcesos();
      return;
    }

    const generacion = ++this.peticionProcesos;
    this.cargandoProcesos.set(true);
    this.asignacionService.listarProcesos(
      menu.codm,
      this.filtroProcesos(),
      this.filtroAsignacion(),
      this.paginaProcesos(),
      this.TAMANO_PAGINA
    ).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionProcesos) return;
        if (
          respuesta.totalPaginas > 0
          && this.paginaProcesos() >= respuesta.totalPaginas
        ) {
          this.paginaProcesos.set(respuesta.totalPaginas - 1);
          this.buscarProcesos();
          return;
        }
        if (respuesta.totalPaginas === 0 && this.paginaProcesos() !== 0) {
          this.paginaProcesos.set(0);
          this.buscarProcesos();
          return;
        }

        this.procesos.set(respuesta.contenido);
        this.totalPaginasProcesos.set(respuesta.totalPaginas);
        this.paginaProcesos.set(respuesta.paginaActual);
        this.cargandoProcesos.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionProcesos) return;
        this.procesos.set([]);
        this.totalPaginasProcesos.set(0);
        this.cargandoProcesos.set(false);
        this.mostrarErrorSesion(err, 'No se pudo cargar la lista de procesos.');
      }
    });
  }

  private limpiarProcesos(): void {
    this.peticionProcesos++;
    this.procesos.set([]);
    this.totalPaginasProcesos.set(0);
    this.paginaProcesos.set(0);
    this.cargandoProcesos.set(false);
  }

  private quitarProcesando(codp: number): void {
    this.procesandoCodigos.update(codigos => {
      const actualizados = new Set(codigos);
      actualizados.delete(codp);
      return actualizados;
    });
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
        'Tu rol no tiene permiso para usar esta pantalla.'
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
    this.mostrarAviso('Ocurrió un problema', detalle);
  }

  private normalizarRuta(ruta: string): string {
    const rutaSinBarraFinal = ruta.split('?')[0].replace(/\/+$/, '');
    return rutaSinBarraFinal || '/';
  }
}
