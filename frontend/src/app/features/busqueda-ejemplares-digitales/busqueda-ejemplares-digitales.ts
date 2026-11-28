import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { ModalService } from '../../core/modal.service';
import { Area } from '../../model/area.interface';
import { Editorial } from '../../model/editorial.interface';
import { Tipo } from '../../model/tipo.interface';
import { DocumentoDigitalBusqueda, EjemplarBusqueda } from '../../model/busqueda-ejemplares-digitales.interface';
import { AreasService } from '../../services/areas.service';
import { EditorialesService } from '../../services/editoriales.service';
import { TiposService } from '../../services/tipos.service';
import { BusquedaEjemplaresDigitalesService } from '../../services/busqueda-ejemplares-digitales.service';
import { MenuService } from '../../services/menu.service';

@Component({
  selector: 'app-busqueda-ejemplares-digitales',
  standalone: true,
  templateUrl: './busqueda-ejemplares-digitales.html',
  styleUrls: ['../gestion-crud.css', './busqueda-ejemplares-digitales.css']
})
export class BusquedaEjemplaresDigitales implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly busquedaService = inject(BusquedaEjemplaresDigitalesService);
  private readonly areasService = inject(AreasService);
  private readonly editorialesService = inject(EditorialesService);
  private readonly tiposService = inject(TiposService);
  private readonly modalService = inject(ModalService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly router = inject(Router);
  private readonly TAMANO_PAGINA = 10;
  private peticionBusqueda = 0;
  private peticionDocumento = 0;
  private objectUrl: string | null = null;

  readonly nombreProceso = computed(() => {
    const guardado = history.state?.nombreProceso;
    if (guardado) return guardado;
    const ruta = location.pathname.replace(/\/+$/, '');
    const proceso = this.menuService.menus().flatMap(menu => menu.procesos)
      .find(item => item.enlace.replace(/\/+$/, '') === ruta);
    return proceso?.nombre ?? 'Búsqueda de Ejemplares Digitales';
  });

  filtroTitulo = signal('');
  filtroAutor = signal('');
  filtroArea = signal<number | null>(null);
  filtroEditorial = signal<number | null>(null);
  filtroTipo = signal<number | null>(null);
  areas = signal<Area[]>([]);
  editoriales = signal<Editorial[]>([]);
  tipos = signal<Tipo[]>([]);
  resultados = signal<EjemplarBusqueda[]>([]);
  pagina = signal(0);
  totalElementos = signal(0);
  totalPaginas = signal(0);
  cargando = signal(false);
  cargandoDocumento = signal(false);
  urlDocumento = signal<SafeResourceUrl | null>(null);
  visorExpandido = signal(false);
  tituloDocumento = signal('');
  avisoTitulo = signal('');
  avisoMensaje = signal('');

  readonly paginasVisibles = computed(() => {
    const total = this.totalPaginas();
    const actual = this.pagina();
    if (total <= 0) return [];
    const inicio = Math.min(Math.max(actual - 2, 0), Math.max(total - 5, 0));
    return Array.from({ length: Math.min(5, total - inicio) }, (_, indice) => inicio + indice);
  });

  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;
  @ViewChild('modalDocumento') modalDocumentoElement!: ElementRef;

  constructor() {
    this.cargarOpciones();
    this.buscar();
  }

  buscarAlPresionarEnter(event: Event, campo: 'titulo' | 'autor'): void {
    const valor = (event.target as HTMLInputElement).value;
    if (campo === 'titulo') this.filtroTitulo.set(valor);
    else this.filtroAutor.set(valor);
    this.buscar(0);
  }

  cambiarArea(event: Event): void {
    this.filtroArea.set(this.leerCodigo(event));
    this.buscar(0);
  }

  cambiarEditorial(event: Event): void {
    this.filtroEditorial.set(this.leerCodigo(event));
    this.buscar(0);
  }

  cambiarTipo(event: Event): void {
    this.filtroTipo.set(this.leerCodigo(event));
    this.buscar(0);
  }

  buscar(pagina = this.pagina()): void {
    const generacion = ++this.peticionBusqueda;
    this.pagina.set(pagina);
    this.cargando.set(true);
    this.busquedaService.buscar({
      titulo: this.filtroTitulo(),
      autor: this.filtroAutor(),
      coda: this.filtroArea(),
      code: this.filtroEditorial(),
      codtipo: this.filtroTipo(),
      page: pagina,
      size: this.TAMANO_PAGINA
    }).subscribe({
      next: respuesta => {
        if (generacion !== this.peticionBusqueda) return;
        if (respuesta.totalPaginas > 0 && pagina >= respuesta.totalPaginas) {
          this.buscar(respuesta.totalPaginas - 1);
          return;
        }
        if (respuesta.totalPaginas === 0 && pagina !== 0) {
          this.buscar(0);
          return;
        }
        this.resultados.set(respuesta.contenido);
        this.totalElementos.set(respuesta.totalElementos);
        this.totalPaginas.set(respuesta.totalPaginas);
        this.pagina.set(respuesta.paginaActual);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionBusqueda) return;
        this.resultados.set([]);
        this.totalElementos.set(0);
        this.totalPaginas.set(0);
        this.cargando.set(false);
        this.mostrarError(err, 'No se pudo realizar la búsqueda de ejemplares.');
      }
    });
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPaginas() || pagina === this.pagina()) return;
    this.buscar(pagina);
  }

  esUltimaPagina(): boolean {
    return this.totalPaginas() === 0 || this.pagina() >= this.totalPaginas() - 1;
  }

  documentoPrincipal(ejemplar: EjemplarBusqueda): DocumentoDigitalBusqueda | null {
    return ejemplar.documentosDigitales.find(documento => documento.archivoDisponible) ?? null;
  }

  abrirDocumento(event: Event, ejemplar: EjemplarBusqueda, documento: DocumentoDigitalBusqueda): void {
    event.preventDefault();
    if (!documento.archivoDisponible || this.cargandoDocumento()) return;
    const generacion = ++this.peticionDocumento;
    this.cargandoDocumento.set(true);
    this.tituloDocumento.set(`${ejemplar.titulo} · ${documento.tipo}`);
    this.busquedaService.obtenerDocumento(ejemplar.codt, documento.codtipo).subscribe({
      next: archivo => {
        if (generacion !== this.peticionDocumento) return;
        this.liberarDocumentoActual();
        this.objectUrl = URL.createObjectURL(archivo);
        this.urlDocumento.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.objectUrl));
        this.cargandoDocumento.set(false);
        this.visorExpandido.set(false);
        this.modalService.mostrar(this.modalDocumentoElement);
      },
      error: (err: HttpErrorResponse) => {
        if (generacion !== this.peticionDocumento) return;
        this.cargandoDocumento.set(false);
        this.mostrarError(err, 'No se pudo abrir el documento digital.');
      }
    });
  }

  cerrarDocumento(): void {
    this.modalService.cerrar(this.modalDocumentoElement);
    this.visorExpandido.set(false);
    this.peticionDocumento++;
    this.cargandoDocumento.set(false);
    this.liberarDocumentoActual();
  }

  alternarPantallaCompleta(): void {
    this.visorExpandido.update(expandido => !expandido);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) return 'Sin fecha';
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  mostrarAviso(titulo: string, mensaje: string): void {
    this.avisoTitulo.set(titulo);
    this.avisoMensaje.set(mensaje);
    this.modalService.mostrar(this.modalAvisoElement);
  }

  cerrarAviso(): void { this.modalService.cerrar(this.modalAvisoElement); }

  ngOnDestroy(): void {
    this.peticionBusqueda++;
    this.peticionDocumento++;
    this.liberarDocumentoActual();
  }

  private cargarOpciones(): void {
    this.areasService.listarOpciones().subscribe({
      next: opciones => this.areas.set(opciones),
      error: (err: HttpErrorResponse) => this.mostrarError(err, 'No se pudieron cargar las áreas.')
    });
    this.editorialesService.listarOpciones().subscribe({
      next: opciones => this.editoriales.set(opciones),
      error: (err: HttpErrorResponse) => this.mostrarError(err, 'No se pudieron cargar las editoriales.')
    });
    this.tiposService.listarOpciones().subscribe({
      next: opciones => this.tipos.set(opciones.filter(tipo => tipo.sw === 1)),
      error: (err: HttpErrorResponse) => this.mostrarError(err, 'No se pudieron cargar los tipos.')
    });
  }

  private leerCodigo(event: Event): number | null {
    const valor = (event.target as HTMLSelectElement).value;
    return valor ? Number(valor) : null;
  }

  private liberarDocumentoActual(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
    this.urlDocumento.set(null);
  }

  private mostrarError(err: HttpErrorResponse, mensaje: string): void {
    if (err.status === 403) {
      this.mostrarAviso('Sin permiso', 'Tu rol no tiene permiso para usar esta pantalla.');
      this.router.navigate(['/']);
      return;
    }
    this.mostrarAviso('Ocurrió un problema', mensaje);
  }
}
