import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { Area } from '../../model/area.interface';
import { Editorial } from '../../model/editorial.interface';
import { Ejemplar } from '../../model/ejemplar.interface';
import { Texto } from '../../model/texto.interface';
import { Tipo } from '../../model/tipo.interface';
import { AreasService } from '../../services/areas.service';
import { EditorialesService } from '../../services/editoriales.service';
import { EjemplaresService } from '../../services/ejemplares.service';
import { MenuService } from '../../services/menu.service';
import { TextosService } from '../../services/textos.service';
import { TiposService } from '../../services/tipos.service';

type FiltroEstadoTexto = '1' | '0' | 'TODOS';
type FiltroEstadoEjemplar = '1' | '0';

@Component({
  selector: 'app-gestion-ejemplares',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-ejemplares.html',
  styleUrls: ['../gestion-crud.css', './gestion-ejemplares.css']
})
export class GestionEjemplares implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly textosService = inject(TextosService);
  private readonly ejemplaresService = inject(EjemplaresService);
  private readonly areasService = inject(AreasService);
  private readonly editorialesService = inject(EditorialesService);
  private readonly tiposService = inject(TiposService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  private readonly TAMANO_PAGINA_TEXTOS = 15;
  private readonly TAMANO_PAGINA_EJEMPLARES = 10;
  private peticionTextos = 0;
  private peticionEjemplares = 0;

  readonly nombreProceso = computed(() => {
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;

    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);

    return proceso?.nombre ?? 'Gestión de Ejemplares';
  });

  filtroTexto = signal<string>('');
  filtroEstadoTexto = signal<FiltroEstadoTexto>('1');
  filtroEditorial = signal<number | null>(null);
  filtroArea = signal<number | null>(null);
  filtroTipo = signal<number | null>(null);

  paginaTextos = signal<number>(0);
  totalPaginasTextos = signal<number>(0);
  textos = signal<Texto[]>([]);
  cargandoTextos = signal<boolean>(false);

  editoriales = signal<Editorial[]>([]);
  areas = signal<Area[]>([]);
  tipos = signal<Tipo[]>([]);

  textoSeleccionado = signal<Texto | null>(null);
  filtroEstadoEjemplar = signal<FiltroEstadoEjemplar>('1');
  paginaEjemplares = signal<number>(0);
  totalPaginasEjemplares = signal<number>(0);
  ejemplares = signal<Ejemplar[]>([]);
  cargandoEjemplares = signal<boolean>(false);

  readonly paginasTextosVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasTextos(), this.paginaTextos())
  );

  readonly paginasEjemplaresVisibles = computed(() =>
    this.calcularPaginas(this.totalPaginasEjemplares(), this.paginaEjemplares())
  );

  @ViewChild('modalEstado') modalEstadoElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;
  @ViewChild('modalFormulario') modalFormularioElement!: ElementRef;
  @ViewChild('modalConfirmarInventario') modalConfirmarInventarioElement!: ElementRef;

  modoInventario = signal<'nuevo' | 'modificar'>('nuevo');
  ejemplarEditando = signal<Ejemplar | null>(null);
  guardandoInventario = signal<boolean>(false);
  preguntaConfirmarInventario = signal<string>('');

  formularioNuevo = new FormGroup({
    codinv: new FormControl<number | null>(null, {
      validators: [
        Validators.required,
        Validators.min(1),
        Validators.max(2147483647),
        Validators.pattern(/^[1-9]\d*$/)
      ]
    })
  });

  formularioModificar = new FormGroup({
    codinvNuevo: new FormControl<number | null>(null, {
      validators: [
        Validators.required,
        Validators.min(1),
        Validators.max(2147483647),
        Validators.pattern(/^[1-9]\d*$/)
      ]
    })
  });

  accionEstado = signal<'baja' | 'habilitar'>('baja');
  preguntaEstado = signal<string>('');
  ejemplarEstado = signal<Ejemplar | null>(null);
  procesandoEstado = signal<boolean>(false);

  avisoTitulo = signal<string>('');
  avisoMensaje = signal<string>('');
  avisoTipo = signal<'exito' | 'error'>('exito');

  constructor() {
    this.cargarOpciones();
    this.buscarTextos();
  }

  buscarAlPresionarEnter(event: Event): void {
    this.filtroTexto.set((event.target as HTMLInputElement).value);
    this.cambiarFiltrosTexto();
  }

  cambiarEstadoTexto(estado: FiltroEstadoTexto): void {
    if (this.filtroEstadoTexto() === estado) return;
    this.filtroEstadoTexto.set(estado);
    this.cambiarFiltrosTexto();
  }

  cambiarEditorial(event: Event): void {
    this.filtroEditorial.set(this.valorSelect(event));
    this.cambiarFiltrosTexto();
  }

  cambiarArea(event: Event): void {
    this.filtroArea.set(this.valorSelect(event));
    this.cambiarFiltrosTexto();
  }

  cambiarTipo(event: Event): void {
    this.filtroTipo.set(this.valorSelect(event));
    this.cambiarFiltrosTexto();
  }

  irAPaginaTextos(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasTextos()
      || pagina === this.paginaTextos()
    ) return;

    this.paginaTextos.set(pagina);
    this.buscarTextos();
  }

  seleccionarTexto(texto: Texto): void {
    if (this.textoSeleccionado()?.codt === texto.codt) return;

    this.textoSeleccionado.set(texto);
    this.filtroEstadoEjemplar.set('1');
    this.paginaEjemplares.set(0);
    this.buscarEjemplares();
  }

  cambiarEstadoEjemplar(estado: FiltroEstadoEjemplar): void {
    if (this.filtroEstadoEjemplar() === estado) return;
    this.filtroEstadoEjemplar.set(estado);
    this.paginaEjemplares.set(0);
    this.buscarEjemplares();
  }

  irAPaginaEjemplares(pagina: number): void {
    if (
      pagina < 0
      || pagina >= this.totalPaginasEjemplares()
      || pagina === this.paginaEjemplares()
    ) return;

    this.paginaEjemplares.set(pagina);
    this.buscarEjemplares();
  }

  nombresTipos(texto: Texto): string {
    if (!texto.tipos || texto.tipos.length === 0) return 'Sin tipo';
    return texto.tipos.map(tipo => tipo.nombre).join(', ');
  }

  abrirNuevo(): void {
    if (!this.textoSeleccionado()) return;
    this.modoInventario.set('nuevo');
    this.ejemplarEditando.set(null);
    this.formularioNuevo.reset({ codinv: null });
    this.guardandoInventario.set(false);
    this.modalService.mostrar(this.modalFormularioElement);
  }

  abrirModificar(ejemplar: Ejemplar): void {
    this.modoInventario.set('modificar');
    this.ejemplarEditando.set(ejemplar);
    this.formularioModificar.reset({ codinvNuevo: null });
    this.guardandoInventario.set(false);
    this.modalService.mostrar(this.modalFormularioElement);
  }

  pedirConfirmacionInventario(): void {
    if (this.guardandoInventario()) return;

    if (this.modoInventario() === 'nuevo') {
      if (this.formularioNuevo.invalid) {
        this.formularioNuevo.markAllAsTouched();
        return;
      }
      const codinv = this.formularioNuevo.controls.codinv.value;
      if (codinv == null) return;
      this.preguntaConfirmarInventario.set(
        `¿Desea registrar el ejemplar con el número ${codinv}?`
      );
    } else {
      if (this.formularioModificar.invalid) {
        this.formularioModificar.markAllAsTouched();
        return;
      }
      const anterior = this.ejemplarEditando()?.codinv;
      const nuevo = this.formularioModificar.controls.codinvNuevo.value;
      if (anterior == null || nuevo == null) return;
      if (anterior === nuevo) {
        this.mostrarAviso(
          'Dato no válido',
          'El nuevo número debe ser diferente al dato anterior.',
          'error'
        );
        return;
      }
      this.preguntaConfirmarInventario.set(
        `¿Desea cambiar el número ${anterior} por ${nuevo}?`
      );
    }

    this.modalService.mostrar(this.modalConfirmarInventarioElement);
  }

  confirmarGuardadoInventario(): void {
    this.modalService.cerrar(this.modalConfirmarInventarioElement);
    if (this.guardandoInventario()) return;

    if (this.modoInventario() === 'nuevo') {
      this.ejecutarNuevoEjemplar();
    } else {
      this.ejecutarModificarCodigo();
    }
  }

  cerrarModalFormulario(): void {
    this.modalService.cerrar(this.modalFormularioElement);
  }

  cerrarConfirmacionInventario(): void {
    this.modalService.cerrar(this.modalConfirmarInventarioElement);
  }

  abrirConfirmarBaja(ejemplar: Ejemplar): void {
    if (ejemplar.estado !== 1) return;
    if (ejemplar.disponible !== 1) {
      this.mostrarAviso(
        'Ejemplar ocupado',
        'No se puede dar de baja un ejemplar ocupado.',
        'error'
      );
      return;
    }

    this.accionEstado.set('baja');
    this.preguntaEstado.set('¿Seguro de dar de baja este ejemplar libre?');
    this.ejemplarEstado.set(ejemplar);
    this.modalService.mostrar(this.modalEstadoElement);
  }

  abrirConfirmarHabilitar(ejemplar: Ejemplar): void {
    if (ejemplar.estado !== 0) return;

    this.accionEstado.set('habilitar');
    this.preguntaEstado.set('¿Seguro de habilitar este ejemplar?');
    this.ejemplarEstado.set(ejemplar);
    this.modalService.mostrar(this.modalEstadoElement);
  }

  confirmarEstado(): void {
    const ejemplar = this.ejemplarEstado();
    if (!ejemplar || this.procesandoEstado()) return;

    if (this.accionEstado() === 'baja') {
      this.ejecutarBaja(ejemplar);
    } else {
      this.ejecutarHabilitar(ejemplar);
    }
  }

  mostrarAviso(titulo: string, mensaje: string, tipo: 'exito' | 'error'): void {
    this.avisoTitulo.set(titulo);
    this.avisoMensaje.set(mensaje);
    this.avisoTipo.set(tipo);
    this.modalService.mostrar(this.modalAvisoElement);
  }

  cerrarAviso(): void {
    this.modalService.cerrar(this.modalAvisoElement);
  }

  cerrarModalEstado(): void {
    this.modalService.cerrar(this.modalEstadoElement);
  }

  ngOnDestroy(): void {
    this.peticionTextos++;
    this.peticionEjemplares++;
  }

  private cambiarFiltrosTexto(): void {
    this.paginaTextos.set(0);
    this.textoSeleccionado.set(null);
    this.limpiarEjemplares();
    this.buscarTextos();
  }

  private buscarTextos(): void {
    this.cargandoTextos.set(true);
    const generacion = ++this.peticionTextos;

    this.textosService
      .listar(
        this.filtroTexto().trim(),
        this.filtroEstadoTexto(),
        this.filtroEditorial(),
        this.filtroArea(),
        this.filtroTipo(),
        this.paginaTextos(),
        this.TAMANO_PAGINA_TEXTOS
      )
      .subscribe({
        next: respuesta => {
          if (generacion !== this.peticionTextos) return;
          this.textos.set(respuesta.contenido);
          this.totalPaginasTextos.set(respuesta.totalPaginas);
          this.paginaTextos.set(respuesta.paginaActual);
          this.cargandoTextos.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (generacion !== this.peticionTextos) return;
          this.textos.set([]);
          this.totalPaginasTextos.set(0);
          this.cargandoTextos.set(false);
          this.mostrarErrorSesion(err, 'No se pudo cargar la lista de textos.');
        }
      });
  }

  private buscarEjemplares(): void {
    const texto = this.textoSeleccionado();
    if (!texto) return;

    this.cargandoEjemplares.set(true);
    const generacion = ++this.peticionEjemplares;

    this.ejemplaresService
      .listar(
        texto.codt,
        this.filtroEstadoEjemplar(),
        this.paginaEjemplares(),
        this.TAMANO_PAGINA_EJEMPLARES
      )
      .subscribe({
        next: respuesta => {
          if (generacion !== this.peticionEjemplares) return;
          if (
            respuesta.totalPaginas > 0
            && this.paginaEjemplares() >= respuesta.totalPaginas
          ) {
            this.paginaEjemplares.set(respuesta.totalPaginas - 1);
            this.buscarEjemplares();
            return;
          }
          if (respuesta.totalPaginas === 0 && this.paginaEjemplares() !== 0) {
            this.paginaEjemplares.set(0);
            this.buscarEjemplares();
            return;
          }
          this.ejemplares.set(respuesta.contenido);
          this.totalPaginasEjemplares.set(respuesta.totalPaginas);
          this.paginaEjemplares.set(respuesta.paginaActual);
          this.cargandoEjemplares.set(false);
        },
        error: (err: HttpErrorResponse) => {
          if (generacion !== this.peticionEjemplares) return;
          this.ejemplares.set([]);
          this.totalPaginasEjemplares.set(0);
          this.cargandoEjemplares.set(false);
          this.mostrarErrorSesion(err, 'No se pudo cargar el detalle de ejemplares.');
        }
      });
  }

  private ejecutarBaja(ejemplar: Ejemplar): void {
    this.procesandoEstado.set(true);
    this.ejemplaresService.darDeBaja(ejemplar.codinv).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.modalService.cerrar(this.modalEstadoElement);
        this.buscarEjemplares();
        this.mostrarAviso(
          'Baja registrada',
          'El ejemplar fue dado de baja correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.modalService.cerrar(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja el ejemplar.');
      }
    });
  }

  private ejecutarHabilitar(ejemplar: Ejemplar): void {
    this.procesandoEstado.set(true);
    this.ejemplaresService.habilitar(ejemplar.codinv).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.modalService.cerrar(this.modalEstadoElement);
        this.buscarEjemplares();
        this.mostrarAviso(
          'Ejemplar habilitado',
          'El ejemplar fue habilitado correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.modalService.cerrar(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo habilitar el ejemplar.');
      }
    });
  }

  private ejecutarNuevoEjemplar(): void {
    const texto = this.textoSeleccionado();
    const codinv = this.formularioNuevo.controls.codinv.value;
    if (!texto || codinv == null || this.formularioNuevo.invalid) return;

    this.guardandoInventario.set(true);
    this.ejemplaresService.crear(texto.codt, codinv).subscribe({
      next: () => {
        this.guardandoInventario.set(false);
        this.modalService.cerrar(this.modalFormularioElement);
        this.filtroEstadoEjemplar.set('1');
        this.paginaEjemplares.set(0);
        this.buscarEjemplares();
        this.mostrarAviso(
          'Ejemplar registrado',
          'El ejemplar se registró correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoInventario.set(false);
        this.mostrarErrorSesion(err, 'No se pudo registrar el ejemplar.');
      }
    });
  }

  private ejecutarModificarCodigo(): void {
    const ejemplar = this.ejemplarEditando();
    const codinvNuevo = this.formularioModificar.controls.codinvNuevo.value;
    if (!ejemplar || codinvNuevo == null || this.formularioModificar.invalid) return;

    this.guardandoInventario.set(true);
    this.ejemplaresService.modificarCodigo(ejemplar.codinv, codinvNuevo).subscribe({
      next: () => {
        this.guardandoInventario.set(false);
        this.modalService.cerrar(this.modalFormularioElement);
        this.buscarEjemplares();
        this.mostrarAviso(
          'Número actualizado',
          'El número de inventario se actualizó correctamente.',
          'exito'
        );
      },
      error: (err: HttpErrorResponse) => {
        this.guardandoInventario.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar el número de inventario.');
      }
    });
  }

  private cargarOpciones(): void {
    forkJoin({
      areas: this.areasService.listarOpciones(),
      editoriales: this.editorialesService.listarOpciones(),
      tipos: this.tiposService.listarOpciones()
    }).subscribe({
      next: ({ areas, editoriales, tipos }) => {
        this.areas.set(areas);
        this.editoriales.set(editoriales);
        this.tipos.set(tipos);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudieron cargar los filtros.');
      }
    });
  }

  private limpiarEjemplares(): void {
    this.peticionEjemplares++;
    this.ejemplares.set([]);
    this.totalPaginasEjemplares.set(0);
    this.paginaEjemplares.set(0);
    this.cargandoEjemplares.set(false);
  }

  private valorSelect(event: Event): number | null {
    const valor = (event.target as HTMLSelectElement).value;
    return valor === '' ? null : Number(valor);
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
    const cuerpo: unknown = err.error;
    let problema: unknown = cuerpo;

    if (typeof cuerpo === 'string' && cuerpo) {
      try {
        problema = JSON.parse(cuerpo);
      } catch {
        detalle = cuerpo;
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
