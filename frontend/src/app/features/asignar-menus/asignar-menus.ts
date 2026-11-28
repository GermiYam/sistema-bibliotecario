import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ModalService } from '../../core/modal.service';
import { FiltroAsignacion, MenuAsignacionRol, RolAsignacionMenu } from '../../model/asignacion-menus.interface';
import { AsignacionMenusService } from '../../services/asignacion-menus.service';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-asignar-menus',
  standalone: true,
  templateUrl: './asignar-menus.html',
  styleUrls: ['../gestion-crud.css', '../asignaciones-relaciones.css']
})
export class AsignarMenus implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly asignacionService = inject(AsignacionMenusService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);
  private readonly TAMANO_PAGINA = 10;
  private peticionRoles = 0;
  private peticionMenus = 0;

  readonly titulo = computed(() => {
    const guardado = history.state?.nombreProceso;
    if (guardado) return guardado;
    const ruta = location.pathname.replace(/\/+$/, '');
    const proceso = this.menuService.menus().flatMap(menu => menu.procesos)
      .find(item => item.enlace.replace(/\/+$/, '') === ruta);
    return proceso?.nombre ?? 'Asignar Menús a un Rol';
  });

  filtroRoles = signal('');
  filtroMenus = signal('');
  filtroAsignacion = signal<FiltroAsignacion>('TODOS');
  roles = signal<RolAsignacionMenu[]>([]);
  rolSeleccionado = signal<RolAsignacionMenu | null>(null);
  paginaRoles = signal(0);
  totalPaginasRoles = signal(0);
  cargandoRoles = signal(false);
  menus = signal<MenuAsignacionRol[]>([]);
  paginaMenus = signal(0);
  totalPaginasMenus = signal(0);
  cargandoMenus = signal(false);
  procesandoCodigos = signal<Set<number>>(new Set());
  avisoTitulo = signal('');
  avisoMensaje = signal('');

  readonly paginasRolesVisibles = computed(() => this.calcularPaginas(this.totalPaginasRoles(), this.paginaRoles()));
  readonly paginasMenusVisibles = computed(() => this.calcularPaginas(this.totalPaginasMenus(), this.paginaMenus()));
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  constructor() { this.buscarRoles(); }

  buscarRolesAlPresionarEnter(event: Event): void {
    this.filtroRoles.set((event.target as HTMLInputElement).value);
    this.paginaRoles.set(0);
    this.rolSeleccionado.set(null);
    this.limpiarMenus();
    this.buscarRoles();
  }
  buscarMenusAlPresionarEnter(event: Event): void {
    this.filtroMenus.set((event.target as HTMLInputElement).value);
    this.paginaMenus.set(0);
    this.buscarMenus();
  }
  cambiarFiltroAsignacion(filtro: FiltroAsignacion): void {
    if (this.filtroAsignacion() === filtro) return;
    this.filtroAsignacion.set(filtro);
    this.paginaMenus.set(0);
    this.buscarMenus();
  }
  seleccionarRol(rol: RolAsignacionMenu): void {
    if (this.rolSeleccionado()?.codr === rol.codr) return;
    this.rolSeleccionado.set(rol);
    this.paginaMenus.set(0);
    this.limpiarMenus();
    this.buscarMenus();
  }
  cambiarAsignacion(menu: MenuAsignacionRol, event: Event): void {
    const rol = this.rolSeleccionado();
    if (!rol || this.estaProcesando(menu.codm)) return;
    const asignado = (event.target as HTMLInputElement).checked;
    this.menus.update(items => items.map(item => item.codm === menu.codm ? { ...item, asignado } : item));
    this.procesandoCodigos.update(codigos => new Set(codigos).add(menu.codm));
    const solicitud = asignado ? this.asignacionService.asignar(rol.codr, menu.codm) : this.asignacionService.quitar(rol.codr, menu.codm);
    solicitud.subscribe({
      next: () => { this.quitarProcesando(menu.codm); this.buscarMenus(); },
      error: (err: HttpErrorResponse) => {
        this.quitarProcesando(menu.codm);
        this.mostrarError(err, asignado ? 'No se pudo asignar el menú al rol.' : 'No se pudo quitar el menú del rol.');
        this.buscarMenus();
      }
    });
  }
  estaProcesando(codigo: number): boolean { return this.procesandoCodigos().has(codigo); }
  irAPaginaRoles(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginasRoles() || pagina === this.paginaRoles()) return;
    this.paginaRoles.set(pagina); this.rolSeleccionado.set(null); this.limpiarMenus(); this.buscarRoles();
  }
  irAPaginaMenus(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginasMenus() || pagina === this.paginaMenus()) return;
    this.paginaMenus.set(pagina); this.buscarMenus();
  }
  esUltimaPaginaRoles(): boolean { return this.totalPaginasRoles() === 0 || this.paginaRoles() >= this.totalPaginasRoles() - 1; }
  esUltimaPaginaMenus(): boolean { return this.totalPaginasMenus() === 0 || this.paginaMenus() >= this.totalPaginasMenus() - 1; }
  mostrarAviso(titulo: string, mensaje: string): void { this.avisoTitulo.set(titulo); this.avisoMensaje.set(mensaje); this.modalService.mostrar(this.modalAvisoElement); }
  cerrarAviso(): void { this.modalService.cerrar(this.modalAvisoElement); }
  ngOnDestroy(): void { this.peticionRoles++; this.peticionMenus++; }

  private buscarRoles(): void {
    const generacion = ++this.peticionRoles; this.cargandoRoles.set(true);
    this.asignacionService.listarRoles(this.filtroRoles(), this.paginaRoles(), this.TAMANO_PAGINA).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionRoles) return;
        if (respuesta.totalPaginas > 0 && this.paginaRoles() >= respuesta.totalPaginas) { this.paginaRoles.set(respuesta.totalPaginas - 1); this.buscarRoles(); return; }
        if (respuesta.totalPaginas === 0 && this.paginaRoles() !== 0) { this.paginaRoles.set(0); this.buscarRoles(); return; }
        this.roles.set(respuesta.contenido); this.totalPaginasRoles.set(respuesta.totalPaginas); this.paginaRoles.set(respuesta.paginaActual); this.cargandoRoles.set(false);
        const actual = this.rolSeleccionado();
        const seleccionado = (actual && respuesta.contenido.find(item => item.codr === actual.codr)) || respuesta.contenido[0] || null;
        if (seleccionado) this.seleccionarRol(seleccionado); else { this.rolSeleccionado.set(null); this.limpiarMenus(); }
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionRoles) return;
        this.roles.set([]); this.totalPaginasRoles.set(0); this.cargandoRoles.set(false); this.rolSeleccionado.set(null); this.limpiarMenus();
        this.mostrarError(err, 'No se pudo cargar la lista de roles.');
      }
    });
  }
  private buscarMenus(): void {
    const rol = this.rolSeleccionado();
    if (!rol) { this.limpiarMenus(); return; }
    const generacion = ++this.peticionMenus; this.cargandoMenus.set(true);
    this.asignacionService.listarMenus(rol.codr, this.filtroMenus(), this.filtroAsignacion(), this.paginaMenus(), this.TAMANO_PAGINA).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionMenus) return;
        if (respuesta.totalPaginas > 0 && this.paginaMenus() >= respuesta.totalPaginas) { this.paginaMenus.set(respuesta.totalPaginas - 1); this.buscarMenus(); return; }
        if (respuesta.totalPaginas === 0 && this.paginaMenus() !== 0) { this.paginaMenus.set(0); this.buscarMenus(); return; }
        this.menus.set(respuesta.contenido); this.totalPaginasMenus.set(respuesta.totalPaginas); this.paginaMenus.set(respuesta.paginaActual); this.cargandoMenus.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionMenus) return;
        this.menus.set([]); this.totalPaginasMenus.set(0); this.cargandoMenus.set(false); this.mostrarError(err, 'No se pudo cargar la lista de menús.');
      }
    });
  }
  private limpiarMenus(): void { this.peticionMenus++; this.menus.set([]); this.totalPaginasMenus.set(0); this.paginaMenus.set(0); this.cargandoMenus.set(false); }
  private quitarProcesando(codigo: number): void { this.procesandoCodigos.update(items => { const copia = new Set(items); copia.delete(codigo); return copia; }); }
  private calcularPaginas(total: number, actual: number): number[] {
    if (total <= 0) return [];
    const inicio = Math.min(Math.max(actual - 2, 0), Math.max(total - 5, 0));
    return Array.from({ length: Math.min(5, total - inicio) }, (_, indice) => inicio + indice);
  }
  private mostrarError(err: HttpErrorResponse, mensaje: string): void {
    if (err.status === 403) { this.mostrarAviso('Sin permiso', 'Tu rol no tiene permiso para usar esta pantalla.'); this.router.navigate(['/']); return; }
    let detalle = mensaje; let problema: unknown = err.error;
    if (typeof err.error === 'string' && err.error) { try { problema = JSON.parse(err.error); } catch { detalle = err.error; } }
    if (problema && typeof problema === 'object') {
      const cuerpo = problema as { detail?: unknown; message?: unknown };
      if (typeof cuerpo.detail === 'string' && cuerpo.detail) detalle = cuerpo.detail;
      else if (typeof cuerpo.message === 'string' && cuerpo.message) detalle = cuerpo.message;
    }
    this.mostrarAviso('Ocurrió un problema', detalle);
  }
}
