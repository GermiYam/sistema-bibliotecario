import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Autor, AutorDetalle } from '../../model/autor.interface';
import { MenuService } from '../../services/menu.service';
import { AutoresService } from '../../services/autores.service';

type FiltroEstado = '1' | '0' | 'TODOS';

@Component({
  selector: 'app-gestion-autores',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-autores.html',
  styleUrls: ['../gestion-crud.css']
})
export class GestionAutores implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly autoresService = inject(AutoresService);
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

    return proceso?.nombre ?? 'Gestión Autores';
  });

  filtroTexto = signal<string>('');
  filtroEstado = signal<FiltroEstado>('1');

  pagina = signal<number>(0);
  totalPaginas = signal<number>(0);

  autores = signal<Autor[]>([]);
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

  @ViewChild('modalAutor') modalAutorElement!: ElementRef;
  @ViewChild('modalConfirmar') modalConfirmarElement!: ElementRef;
  @ViewChild('modalVer') modalVerElement!: ElementRef;
  @ViewChild('modalEstado') modalEstadoElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  modoFormulario = signal<'nuevo' | 'modificar'>('nuevo');
  autorEditando = signal<Autor | null>(null);
  guardando = signal<boolean>(false);
  preguntaConfirmar = signal<string>('');

  autorForm = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(60)]
    }),
    ap: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(40)]
    }),
    am: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(40)]
    }),
    genero: new FormControl('M', {
      nonNullable: true,
      validators: [Validators.required]
    })
  });

  autorVer = signal<Autor | null>(null);
  detalleVer = signal<AutorDetalle | null>(null);

  accionEstado = signal<'baja' | 'habilitar'>('baja');
  preguntaEstado = signal<string>('');
  autorEstado = signal<Autor | null>(null);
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

    this.autoresService
      .listar(
        this.filtroTexto().trim(),
        this.filtroEstado(),
        this.pagina(),
        this.TAMANO_PAGINA
      )
      .subscribe({
        next: resp => {
          if (generacion !== this.peticionListado) return;

          this.autores.set(resp.contenido);
          this.totalPaginas.set(resp.totalPaginas);
          this.pagina.set(resp.paginaActual);
          this.cargando.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (generacion !== this.peticionListado) return;

          this.cargando.set(false);
          this.autores.set([]);
          this.totalPaginas.set(0);
          this.mostrarErrorSesion(err, 'No se pudo cargar la lista de autores.');
        }
      });
  }

  abrirNuevo(): void {
    this.modoFormulario.set('nuevo');
    this.autorEditando.set(null);
    this.autorForm.reset({ nombre: '', ap: '', am: '', genero: 'M' });
    this.mostrarModal(this.modalAutorElement);
  }

  abrirModificar(autor: Autor): void {
    this.modoFormulario.set('modificar');
    this.autorEditando.set(autor);
    this.autorForm.reset({
      nombre: autor.nombre,
      ap: autor.ap ?? '',
      am: autor.am ?? '',
      genero: autor.genero === 'F' ? 'F' : 'M'
    });
    this.mostrarModal(this.modalAutorElement);
  }

  pedirConfirmacion(): void {
    if (this.autorForm.invalid || this.guardando()) return;

    const nombre = this.autorForm.getRawValue().nombre.trim();
    if (nombre === '') {
      this.mostrarAviso('Dato no válido', 'El nombre del autor es obligatorio.', 'error');
      return;
    }

    this.preguntaConfirmar.set(
      this.modoFormulario() === 'nuevo'
        ? '¿Desea registrar este autor..?'
        : '¿Desea modificar los datos de este autor..?'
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
    if (this.autorForm.invalid || this.guardando()) return;

    const datos = this.autorForm.getRawValue();
    const nombre = datos.nombre.trim();
    if (nombre === '') {
      this.mostrarAviso('Dato no válido', 'El nombre del autor es obligatorio.', 'error');
      return;
    }

    const solicitud = {
      nombre,
      ap: datos.ap.trim() || null,
      am: datos.am.trim() || null,
      genero: datos.genero
    };

    this.guardando.set(true);

    if (this.modoFormulario() === 'nuevo') {
      this.autoresService.crear(solicitud).subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrarModal(this.modalAutorElement);
          this.pagina.set(0);
          this.buscar();
          this.mostrarAviso('Autor registrado', 'El autor se registró correctamente.', 'exito');
        },
        error: (err: HttpErrorResponse) => {
          this.guardando.set(false);
          this.mostrarErrorSesion(err, 'No se pudo registrar el autor.');
        }
      });
      return;
    }

    const coda = this.autorEditando()?.coda;
    if (coda == null) {
      this.guardando.set(false);
      return;
    }

    this.autoresService.modificar(coda, solicitud).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModal(this.modalAutorElement);
        this.buscar();
        this.mostrarAviso('Datos actualizados', 'Los datos del autor se modificaron correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar los datos del autor.');
      }
    });
  }

  abrirVer(autor: Autor): void {
    this.autorVer.set(autor);

    this.autoresService.obtener(autor.coda).subscribe({
      next: detalle => {
        this.detalleVer.set(detalle);
        this.mostrarModal(this.modalVerElement);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudo cargar los datos del autor.');
      }
    });
  }

  imprimirDetalle(): void {
    window.print();
  }

  apellidosYNombres(autor: Pick<Autor, 'nombre' | 'ap' | 'am'>): string {
    const apellidos = [autor.ap, autor.am]
      .filter(apellido => apellido && apellido.trim() !== '')
      .join(' ');
    const nombre = (autor.nombre ?? '').trim();
    return apellidos ? `${apellidos}, ${nombre}` : nombre;
  }

  etiquetaGenero(genero: string | null): string {
    if (genero === 'M') return 'Masculino';
    if (genero === 'F') return 'Femenino';
    return '-';
  }

  abrirConfirmarBaja(autor: Autor): void {
    this.accionEstado.set('baja');
    this.preguntaEstado.set('Seguro de Eliminar Datos del Autor ?');
    this.autorEstado.set(autor);
    this.mostrarModal(this.modalEstadoElement);
  }

  abrirConfirmarHabilitar(autor: Autor): void {
    this.accionEstado.set('habilitar');
    this.preguntaEstado.set('Seguro de Habilitar el Autor ?');
    this.autorEstado.set(autor);
    this.mostrarModal(this.modalEstadoElement);
  }

  confirmarEstado(): void {
    const autor = this.autorEstado();
    if (!autor || this.procesandoEstado()) return;

    if (this.accionEstado() === 'baja') {
      this.ejecutarBaja(autor);
    } else {
      this.ejecutarHabilitar(autor);
    }
  }

  private ejecutarBaja(autor: Autor): void {
    this.procesandoEstado.set(true);
    this.autoresService.darDeBaja(autor.coda).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Baja registrada', 'El autor fue dado de baja correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja el autor.');
      }
    });
  }

  private ejecutarHabilitar(autor: Autor): void {
    this.procesandoEstado.set(true);
    this.autoresService.habilitar(autor.coda).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Autor habilitado', 'El autor fue habilitado correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo habilitar el autor.');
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

  cerrarModalAutor(): void {
    this.cerrarModal(this.modalAutorElement);
  }

  cerrarModalVer(): void {
    this.cerrarModal(this.modalVerElement);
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
