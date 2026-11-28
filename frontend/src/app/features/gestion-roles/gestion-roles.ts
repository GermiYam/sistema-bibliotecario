import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Rol } from '../../model/rol.interface';
import { MenuService } from '../../services/menu.service';
import { RolesService } from '../../services/roles.service';

type FiltroEstado = '1' | '0' | 'TODOS';

@Component({
  selector: 'app-gestion-roles',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-roles.html',
  styleUrls: ['../gestion-crud.css']
})
export class GestionRoles implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly rolesService = inject(RolesService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);
  private readonly navegacionActualizada = signal(0);

  private readonly TAMANO_PAGINA = 15;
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

    return proceso?.nombre ?? 'Gestión Roles';
  });

  filtroTexto = signal<string>('');
  filtroEstado = signal<FiltroEstado>('1');

  pagina = signal<number>(0);
  totalPaginas = signal<number>(0);

  roles = signal<Rol[]>([]);
  cargando = signal<boolean>(false);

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

  @ViewChild('modalRol') modalRolElement!: ElementRef;
  @ViewChild('modalConfirmar') modalConfirmarElement!: ElementRef;
  @ViewChild('modalEstado') modalEstadoElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  modoFormulario = signal<'nuevo' | 'modificar'>('nuevo');
  rolEditando = signal<Rol | null>(null);
  guardando = signal<boolean>(false);
  preguntaConfirmar = signal<string>('');

  rolForm = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(40)]
    })
  });

  accionEstado = signal<'baja' | 'habilitar'>('baja');
  preguntaEstado = signal<string>('');
  rolEstado = signal<Rol | null>(null);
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

    this.buscar();
  }

  esRolProtegido(rol: Rol): boolean {
    return rol.nombre === 'ROLE_ADMIN';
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

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginas() || pagina === this.pagina()) return;
    this.pagina.set(pagina);
    this.buscar();
  }

  buscar(): void {
    this.cargando.set(true);
    const generacion = ++this.peticionListado;

    this.rolesService
      .listar(
        this.filtroTexto().trim(),
        this.filtroEstado(),
        this.pagina(),
        this.TAMANO_PAGINA
      )
      .subscribe({
        next: resp => {
          if (generacion !== this.peticionListado) return;

          this.roles.set(resp.contenido);
          this.totalPaginas.set(resp.totalPaginas);
          this.pagina.set(resp.paginaActual);
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (generacion !== this.peticionListado) return;

          this.cargando.set(false);
          this.roles.set([]);
          this.totalPaginas.set(0);
          this.mostrarErrorSesion(err, 'No se pudo cargar la lista de roles.');
        }
      });
  }

  abrirNuevo(): void {
    this.modoFormulario.set('nuevo');
    this.rolEditando.set(null);
    this.rolForm.reset({ nombre: '' });
    this.mostrarModal(this.modalRolElement);
  }

  abrirModificar(rol: Rol): void {
    if (this.esRolProtegido(rol)) return;

    this.modoFormulario.set('modificar');
    this.rolEditando.set(rol);
    this.rolForm.reset({ nombre: rol.nombre });
    this.mostrarModal(this.modalRolElement);
  }

  pedirConfirmacion(): void {
    if (this.rolForm.invalid || this.guardando()) return;

    const nombre = this.normalizarNombre(this.rolForm.getRawValue().nombre);
    if (!this.validarNombre(nombre)) return;

    this.preguntaConfirmar.set(
      this.modoFormulario() === 'nuevo'
        ? '¿Desea registrar este rol..?'
        : '¿Desea modificar los datos de este rol..?'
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
    if (this.rolForm.invalid || this.guardando()) return;

    const nombre = this.normalizarNombre(this.rolForm.getRawValue().nombre);
    if (!this.validarNombre(nombre)) return;

    const solicitud = {
      nombre
    };

    this.guardando.set(true);

    if (this.modoFormulario() === 'nuevo') {
      this.rolesService.crear(solicitud).subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrarModal(this.modalRolElement);
          this.pagina.set(0);
          this.buscar();
          this.mostrarAviso('Rol registrado', 'El rol se registró correctamente.', 'exito');
        },
        error: (err: HttpErrorResponse) => {
          this.guardando.set(false);
          this.mostrarErrorSesion(err, 'No se pudo registrar el rol.');
        }
      });
      return;
    }

    const codr = this.rolEditando()?.codr;
    if (codr == null) {
      this.guardando.set(false);
      return;
    }

    this.rolesService.modificar(codr, solicitud).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal(this.modalRolElement);
        this.buscar();
        this.mostrarAviso('Datos actualizados', 'Los datos del rol se modificaron correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar los datos del rol.');
      }
    });
  }

  abrirConfirmarBaja(rol: Rol): void {
    if (this.esRolProtegido(rol)) return;

    this.accionEstado.set('baja');
    this.preguntaEstado.set('Seguro de Eliminar Datos del Rol ?');
    this.rolEstado.set(rol);
    this.mostrarModal(this.modalEstadoElement);
  }

  abrirConfirmarHabilitar(rol: Rol): void {
    this.accionEstado.set('habilitar');
    this.preguntaEstado.set('Seguro de Habilitar el Rol ?');
    this.rolEstado.set(rol);
    this.mostrarModal(this.modalEstadoElement);
  }

  confirmarEstado(): void {
    const rol = this.rolEstado();
    if (!rol || this.procesandoEstado()) return;

    if (this.accionEstado() === 'baja') {
      this.ejecutarBaja(rol);
    } else {
      this.ejecutarHabilitar(rol);
    }
  }

  private ejecutarBaja(rol: Rol): void {
    this.procesandoEstado.set(true);
    this.rolesService.darDeBaja(rol.codr).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Baja registrada', 'El rol fue dado de baja correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja el rol.');
      }
    });
  }

  private ejecutarHabilitar(rol: Rol): void {
    this.procesandoEstado.set(true);
    this.rolesService.habilitar(rol.codr).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Rol habilitado', 'El rol fue habilitado correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo habilitar el rol.');
      }
    });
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

  private validarNombre(nombre: string): boolean {
    if (nombre === '') {
      this.mostrarAviso('Dato no válido', 'El nombre del rol es obligatorio.', 'error');
      return false;
    }

    if (!/^ROLE_[A-Z0-9_]+$/.test(nombre)) {
      this.mostrarAviso(
        'Dato no válido',
        'El nombre del rol debe iniciar con ROLE_ y usar solo letras, números o guion bajo.',
        'error'
      );
      return false;
    }

    return true;
  }

  private normalizarNombre(nombre: string): string {
    return nombre.trim().toUpperCase();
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

  cerrarModalRol(): void {
    this.cerrarModal(this.modalRolElement);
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
