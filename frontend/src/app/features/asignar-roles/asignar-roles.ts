import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { ModalService } from '../../core/modal.service';
import { FiltroAsignacion } from '../../model/asignacion-menus.interface';
import { RolAsignacionUsuario, UsuarioAsignacionRol } from '../../model/asignacion-roles.interface';
import { AsignacionRolesService } from '../../services/asignacion-roles.service';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-asignar-roles',
  standalone: true,
  templateUrl: './asignar-roles.html',
  styleUrls: ['../gestion-crud.css', '../asignaciones-relaciones.css']
})
export class AsignarRoles implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly asignacionService = inject(AsignacionRolesService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);
  private readonly TAMANO_PAGINA = 10;
  private peticionUsuarios = 0;
  private peticionRoles = 0;

  readonly titulo = computed(() => {
    const guardado = history.state?.nombreProceso;
    if (guardado) return guardado;
    const ruta = location.pathname.replace(/\/+$/, '');
    const proceso = this.menuService.menus().flatMap(menu => menu.procesos)
      .find(item => item.enlace.replace(/\/+$/, '') === ruta);
    return proceso?.nombre ?? 'Asignar Roles a un Usuario';
  });

  filtroUsuarios = signal('');
  filtroRoles = signal('');
  filtroAsignacion = signal<FiltroAsignacion>('TODOS');
  usuarios = signal<UsuarioAsignacionRol[]>([]);
  usuarioSeleccionado = signal<UsuarioAsignacionRol | null>(null);
  paginaUsuarios = signal(0);
  totalPaginasUsuarios = signal(0);
  cargandoUsuarios = signal(false);
  roles = signal<RolAsignacionUsuario[]>([]);
  paginaRoles = signal(0);
  totalPaginasRoles = signal(0);
  cargandoRoles = signal(false);
  procesandoCodigos = signal<Set<number>>(new Set());
  avisoTitulo = signal('');
  avisoMensaje = signal('');

  readonly paginasUsuariosVisibles = computed(() => this.calcularPaginas(this.totalPaginasUsuarios(), this.paginaUsuarios()));
  readonly paginasRolesVisibles = computed(() => this.calcularPaginas(this.totalPaginasRoles(), this.paginaRoles()));
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  constructor() { this.buscarUsuarios(); }

  buscarUsuariosAlPresionarEnter(event: Event): void {
    this.filtroUsuarios.set((event.target as HTMLInputElement).value);
    this.paginaUsuarios.set(0);
    this.usuarioSeleccionado.set(null);
    this.limpiarRoles();
    this.buscarUsuarios();
  }
  buscarRolesAlPresionarEnter(event: Event): void {
    this.filtroRoles.set((event.target as HTMLInputElement).value);
    this.paginaRoles.set(0);
    this.buscarRoles();
  }
  cambiarFiltroAsignacion(filtro: FiltroAsignacion): void {
    if (this.filtroAsignacion() === filtro) return;
    this.filtroAsignacion.set(filtro);
    this.paginaRoles.set(0);
    this.buscarRoles();
  }
  seleccionarUsuario(usuario: UsuarioAsignacionRol): void {
    if (this.usuarioSeleccionado()?.login === usuario.login) return;
    this.usuarioSeleccionado.set(usuario);
    this.paginaRoles.set(0);
    this.limpiarRoles();
    this.buscarRoles();
  }
  cambiarAsignacion(rol: RolAsignacionUsuario, event: Event): void {
    const usuario = this.usuarioSeleccionado();
    if (!usuario || this.estaProcesando(rol.codr)) return;
    const asignado = (event.target as HTMLInputElement).checked;
    this.roles.update(items => items.map(item => item.codr === rol.codr ? { ...item, asignado } : item));
    this.procesandoCodigos.update(codigos => new Set(codigos).add(rol.codr));
    const solicitud = asignado ? this.asignacionService.asignar(usuario.login, rol.codr) : this.asignacionService.quitar(usuario.login, rol.codr);
    solicitud.subscribe({
      next: () => { this.quitarProcesando(rol.codr); this.buscarRoles(); },
      error: (err: HttpErrorResponse) => {
        this.quitarProcesando(rol.codr);
        this.mostrarError(err, asignado ? 'No se pudo asignar el rol al usuario.' : 'No se pudo quitar el rol del usuario.');
        this.buscarRoles();
      }
    });
  }
  estaProcesando(codigo: number): boolean { return this.procesandoCodigos().has(codigo); }
  irAPaginaUsuarios(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginasUsuarios() || pagina === this.paginaUsuarios()) return;
    this.paginaUsuarios.set(pagina); this.usuarioSeleccionado.set(null); this.limpiarRoles(); this.buscarUsuarios();
  }
  irAPaginaRoles(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginasRoles() || pagina === this.paginaRoles()) return;
    this.paginaRoles.set(pagina); this.buscarRoles();
  }
  esUltimaPaginaUsuarios(): boolean { return this.totalPaginasUsuarios() === 0 || this.paginaUsuarios() >= this.totalPaginasUsuarios() - 1; }
  esUltimaPaginaRoles(): boolean { return this.totalPaginasRoles() === 0 || this.paginaRoles() >= this.totalPaginasRoles() - 1; }
  mostrarAviso(titulo: string, mensaje: string): void { this.avisoTitulo.set(titulo); this.avisoMensaje.set(mensaje); this.modalService.mostrar(this.modalAvisoElement); }
  cerrarAviso(): void { this.modalService.cerrar(this.modalAvisoElement); }
  ngOnDestroy(): void { this.peticionUsuarios++; this.peticionRoles++; }

  private buscarUsuarios(): void {
    const generacion = ++this.peticionUsuarios; this.cargandoUsuarios.set(true);
    this.asignacionService.listarUsuarios(this.filtroUsuarios(), this.paginaUsuarios(), this.TAMANO_PAGINA).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionUsuarios) return;
        if (respuesta.totalPaginas > 0 && this.paginaUsuarios() >= respuesta.totalPaginas) { this.paginaUsuarios.set(respuesta.totalPaginas - 1); this.buscarUsuarios(); return; }
        if (respuesta.totalPaginas === 0 && this.paginaUsuarios() !== 0) { this.paginaUsuarios.set(0); this.buscarUsuarios(); return; }
        this.usuarios.set(respuesta.contenido); this.totalPaginasUsuarios.set(respuesta.totalPaginas); this.paginaUsuarios.set(respuesta.paginaActual); this.cargandoUsuarios.set(false);
        const actual = this.usuarioSeleccionado();
        const seleccionado = (actual && respuesta.contenido.find(item => item.login === actual.login)) || respuesta.contenido[0] || null;
        if (seleccionado) this.seleccionarUsuario(seleccionado); else { this.usuarioSeleccionado.set(null); this.limpiarRoles(); }
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionUsuarios) return;
        this.usuarios.set([]); this.totalPaginasUsuarios.set(0); this.cargandoUsuarios.set(false); this.usuarioSeleccionado.set(null); this.limpiarRoles();
        this.mostrarError(err, 'No se pudo cargar la lista de usuarios.');
      }
    });
  }
  private buscarRoles(): void {
    const usuario = this.usuarioSeleccionado();
    if (!usuario) { this.limpiarRoles(); return; }
    const generacion = ++this.peticionRoles; this.cargandoRoles.set(true);
    this.asignacionService.listarRoles(usuario.login, this.filtroRoles(), this.filtroAsignacion(), this.paginaRoles(), this.TAMANO_PAGINA).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionRoles) return;
        if (respuesta.totalPaginas > 0 && this.paginaRoles() >= respuesta.totalPaginas) { this.paginaRoles.set(respuesta.totalPaginas - 1); this.buscarRoles(); return; }
        if (respuesta.totalPaginas === 0 && this.paginaRoles() !== 0) { this.paginaRoles.set(0); this.buscarRoles(); return; }
        this.roles.set(respuesta.contenido); this.totalPaginasRoles.set(respuesta.totalPaginas); this.paginaRoles.set(respuesta.paginaActual); this.cargandoRoles.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionRoles) return;
        this.roles.set([]); this.totalPaginasRoles.set(0); this.cargandoRoles.set(false); this.mostrarError(err, 'No se pudo cargar la lista de roles.');
      }
    });
  }
  private limpiarRoles(): void { this.peticionRoles++; this.roles.set([]); this.totalPaginasRoles.set(0); this.paginaRoles.set(0); this.cargandoRoles.set(false); }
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
