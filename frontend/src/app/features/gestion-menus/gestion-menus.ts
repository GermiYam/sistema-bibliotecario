import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { MenuGestion } from '../../model/menu-gestion.interface';
import { MenuService } from '../../services/menu.service';
import { MenusGestionService } from '../../services/menus-gestion.service';

type FiltroEstado = '1' | '0' | 'TODOS';

@Component({
  selector: 'app-gestion-menus',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-menus.html',
  styleUrls: ['../gestion-crud.css']
})
export class GestionMenus implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly menusGestionService = inject(MenusGestionService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);
  private readonly navegacionActualizada = signal(0);

  private readonly TAMANO_PAGINA = 10;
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

    return proceso?.nombre ?? 'Gestión Menús';
  });

  filtroTexto = signal<string>('');
  filtroEstado = signal<FiltroEstado>('1');

  pagina = signal<number>(0);
  totalPaginas = signal<number>(0);

  menus = signal<MenuGestion[]>([]);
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

  @ViewChild('modalMenu') modalMenuElement!: ElementRef;
  @ViewChild('modalConfirmar') modalConfirmarElement!: ElementRef;
  @ViewChild('modalEstado') modalEstadoElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  modoFormulario = signal<'nuevo' | 'modificar'>('nuevo');
  menuEditando = signal<MenuGestion | null>(null);
  guardando = signal<boolean>(false);
  preguntaConfirmar = signal<string>('');

  menuForm = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(40)]
    })
  });

  accionEstado = signal<'baja' | 'habilitar'>('baja');
  preguntaEstado = signal<string>('');
  menuEstado = signal<MenuGestion | null>(null);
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

    this.menusGestionService
      .listar(
        this.filtroTexto().trim(),
        this.filtroEstado(),
        this.pagina(),
        this.TAMANO_PAGINA
      )
      .subscribe({
        next: resp => {
          if (generacion !== this.peticionListado) return;

          this.menus.set(resp.contenido);
          this.totalPaginas.set(resp.totalPaginas);
          this.pagina.set(resp.paginaActual);
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (generacion !== this.peticionListado) return;

          this.cargando.set(false);
          this.menus.set([]);
          this.totalPaginas.set(0);
          this.mostrarErrorSesion(err, 'No se pudo cargar la lista de menús.');
        }
      });
  }

  abrirNuevo(): void {
    this.modoFormulario.set('nuevo');
    this.menuEditando.set(null);
    this.menuForm.reset({ nombre: '' });
    this.mostrarModal(this.modalMenuElement);
  }

  abrirModificar(menu: MenuGestion): void {
    this.modoFormulario.set('modificar');
    this.menuEditando.set(menu);
    this.menuForm.reset({ nombre: menu.nombre });
    this.mostrarModal(this.modalMenuElement);
  }

  pedirConfirmacion(): void {
    if (this.menuForm.invalid || this.guardando()) return;

    const nombre = this.menuForm.getRawValue().nombre.trim();
    if (nombre === '') {
      this.mostrarAviso('Dato no válido', 'El nombre del menú es obligatorio.', 'error');
      return;
    }

    this.preguntaConfirmar.set(
      this.modoFormulario() === 'nuevo'
        ? '¿Desea registrar este menú..?'
        : '¿Desea modificar los datos de este menú..?'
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
    if (this.menuForm.invalid || this.guardando()) return;

    const nombre = this.menuForm.getRawValue().nombre.trim();
    if (nombre === '') {
      this.mostrarAviso('Dato no válido', 'El nombre del menú es obligatorio.', 'error');
      return;
    }

    const solicitud = {
      nombre
    };

    this.guardando.set(true);

    if (this.modoFormulario() === 'nuevo') {
      this.menusGestionService.crear(solicitud).subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrarModal(this.modalMenuElement);
          this.pagina.set(0);
          this.buscar();
          this.mostrarAviso('Menú registrado', 'El menú se registró correctamente.', 'exito');
        },
        error: (err: HttpErrorResponse) => {
          this.guardando.set(false);
          this.mostrarErrorSesion(err, 'No se pudo registrar el menú.');
        }
      });
      return;
    }

    const codm = this.menuEditando()?.codm;
    if (codm == null) {
      this.guardando.set(false);
      return;
    }

    this.menusGestionService.modificar(codm, solicitud).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal(this.modalMenuElement);
        this.buscar();
        this.mostrarAviso('Datos actualizados', 'Los datos del menú se modificaron correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar los datos del menú.');
      }
    });
  }

  abrirConfirmarBaja(menu: MenuGestion): void {
    this.accionEstado.set('baja');
    this.preguntaEstado.set('Seguro de Eliminar Datos del Menú ?');
    this.menuEstado.set(menu);
    this.mostrarModal(this.modalEstadoElement);
  }

  abrirConfirmarHabilitar(menu: MenuGestion): void {
    this.accionEstado.set('habilitar');
    this.preguntaEstado.set('Seguro de Habilitar el Menú ?');
    this.menuEstado.set(menu);
    this.mostrarModal(this.modalEstadoElement);
  }

  confirmarEstado(): void {
    const menu = this.menuEstado();
    if (!menu || this.procesandoEstado()) return;

    if (this.accionEstado() === 'baja') {
      this.ejecutarBaja(menu);
    } else {
      this.ejecutarHabilitar(menu);
    }
  }

  private ejecutarBaja(menu: MenuGestion): void {
    this.procesandoEstado.set(true);
    this.menusGestionService.darDeBaja(menu.codm).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Baja registrada', 'El menú fue dado de baja correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja el menú.');
      }
    });
  }

  private ejecutarHabilitar(menu: MenuGestion): void {
    this.procesandoEstado.set(true);
    this.menusGestionService.habilitar(menu.codm).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Menú habilitado', 'El menú fue habilitado correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo habilitar el menú.');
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

  cerrarModalMenu(): void {
    this.cerrarModal(this.modalMenuElement);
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
