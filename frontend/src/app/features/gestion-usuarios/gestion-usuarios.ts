import { Component, ElementRef, OnDestroy, ViewChild, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormArray,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { ModalService } from '../../core/modal.service';
import { PersonaDetalle, PersonaGestion } from '../../model/persona.interface';
import { MenuService } from '../../services/menu.service';
import { PersonasService } from '../../services/personas.service';
import { UsuariosService } from '../../services/usuarios.service';

type FiltroEstado = '1' | '0' | 'TODOS';
type FiltroTipo = 'TODOS' | 'A' | 'P';

@Component({
  selector: 'app-gestion-usuarios',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './gestion-usuarios.html',
  styleUrls: ['../gestion-crud.css', './gestion-usuarios.css']
})
export class GestionUsuarios implements OnDestroy {
  private readonly menuService = inject(MenuService);
  private readonly personasService = inject(PersonasService);
  private readonly usuariosService = inject(UsuariosService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);
  private readonly navegacionActualizada = signal(0);

  readonly FOTO_DEFAULT = this.personasService.FOTO_DEFAULT;
  private readonly TAMANO_PAGINA = 15;

  readonly nombreProceso = computed(() => {
    this.navegacionActualizada();
    const nombreGuardado = history.state?.nombreProceso;
    if (nombreGuardado) return nombreGuardado;

    const rutaActual = this.normalizarRuta(location.pathname);
    const proceso = this.menuService
      .menus()
      .flatMap(menu => menu.procesos)
      .find(item => this.normalizarRuta(item.enlace) === rutaActual);

    return proceso?.nombre ?? 'Gestión Usuarios';
  });

  filtroTexto = signal<string>('');
  filtroTipo = signal<FiltroTipo>('TODOS');
  filtroEstado = signal<FiltroEstado>('1');

  pagina = signal<number>(0);
  totalPaginas = signal<number>(0);
  totalElementos = signal<number>(0);

  personas = signal<PersonaGestion[]>([]);
  cargando = signal<boolean>(false);

  fotos = signal<Record<number, string>>({});
  private fotosObjetos: string[] = [];
  private peticionFotos = 0;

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

  @ViewChild('modalPersona') modalPersonaElement!: ElementRef;
  @ViewChild('modalConfirmar') modalConfirmarElement!: ElementRef;
  @ViewChild('modalUsuario') modalUsuarioElement!: ElementRef;
  @ViewChild('modalVer') modalVerElement!: ElementRef;
  @ViewChild('modalEstado') modalEstadoElement!: ElementRef;
  @ViewChild('modalAviso') modalAvisoElement!: ElementRef;

  modoFormulario = signal<'nuevo' | 'modificar'>('nuevo');
  propositoConfirmar = signal<'persona' | 'usuario'>('persona');
  preguntaConfirmar = signal<string>('');
  personaEditando = signal<PersonaGestion | null>(null);
  nombreArchivoFoto = signal<string>('');
  archivoFoto = signal<File | null>(null);
  errorFoto = signal<string>('');
  guardando = signal<boolean>(false);

  personaForm = new FormGroup({
    nombre: new FormControl('', Validators.required),
    ap: new FormControl(''),
    am: new FormControl(''),
    genero: new FormControl('M', Validators.required),
    tipoper: new FormControl('A', Validators.required),
    cedula: new FormControl<string>(''),
    telefonos: new FormArray<FormControl<string>>([])
  });

  get telefonosArray(): FormArray<FormControl<string>> {
    return this.personaForm.get('telefonos') as FormArray<FormControl<string>>;
  }

  modoUsuario = signal<'asignar' | 'modificar'>('asignar');
  personaUsuario = signal<PersonaGestion | null>(null);
  guardandoUsuario = signal<boolean>(false);

  usuarioForm = new FormGroup({
    login: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required),
    repetir: new FormControl('', Validators.required)
  });

  detalleVer = signal<PersonaDetalle | null>(null);

  accionEstado = signal<'baja' | 'habilitar'>('baja');
  preguntaEstado = signal<string>('');
  personaEstado = signal<PersonaGestion | null>(null);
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

  cambiarTipo(tipo: FiltroTipo): void {
    if (this.filtroTipo() === tipo) return;
    this.filtroTipo.set(tipo);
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
    const generacion = ++this.peticionFotos;

    this.personasService
      .buscarParaGestion(
        this.filtroTexto().trim(),
        this.filtroTipo(),
        this.filtroEstado(),
        this.pagina(),
        this.TAMANO_PAGINA
      )
      .subscribe({
        next: (resp) => {
          this.personas.set(resp.contenido);
          this.totalPaginas.set(resp.totalPaginas);
          this.totalElementos.set(resp.totalElementos);
          this.pagina.set(resp.paginaActual);
          this.cargando.set(false);
          this.cargarFotos(resp.contenido, generacion);
        },
        error: (err: HttpErrorResponse) => {
          this.cargando.set(false);
          this.personas.set([]);
          this.totalPaginas.set(0);
          this.totalElementos.set(0);
          this.liberarFotos();
          this.fotos.set({});
          this.mostrarErrorSesion(err, 'No se pudo cargar la lista de personas.');
        }
      });
  }

  private cargarFotos(personas: PersonaGestion[], generacion: number): void {
    this.liberarFotos();
    this.fotos.set({});

    for (const persona of personas) {
      if (!persona.foto) continue;

      this.personasService.obtenerFoto(persona.codper).subscribe({
        next: (blob) => {
          if (generacion !== this.peticionFotos) return;
          if (!blob.type || !blob.type.startsWith('image/')) return;

          const url = URL.createObjectURL(blob);
          this.fotosObjetos.push(url);
          this.fotos.update(actual => ({ ...actual, [persona.codper]: url }));
        },
        error: () => {
          //foto por defecto
        }
      });
    }
  }

  private liberarFotos(): void {
    for (const url of this.fotosObjetos) {
      URL.revokeObjectURL(url);
    }
    this.fotosObjetos = [];
  }

  fotoDe(persona: PersonaGestion): string {
    return this.fotos()[persona.codper] ?? this.FOTO_DEFAULT;
  }

  fotoDetalle(): string {
    const detalle = this.detalleVer();
    if (!detalle) return this.FOTO_DEFAULT;
    return this.fotos()[detalle.codper] ?? this.FOTO_DEFAULT;
  }

  apellidosYNombres(persona: PersonaGestion): string {
    const apellidos = [persona.ap, persona.am]
      .filter(apellido => apellido && apellido.trim() !== '')
      .join(' ');
    const nombre = (persona.nombre ?? '').trim();
    return apellidos ? `${apellidos}, ${nombre}` : nombre;
  }

  etiquetaTipo(tipoper: string): string {
    if (tipoper === 'A') return 'Administrativo';
    if (tipoper === 'P') return 'Público';
    return tipoper;
  }

  abrirNuevo(): void {
    this.modoFormulario.set('nuevo');
    this.personaEditando.set(null);
    this.personaForm.reset({ genero: 'M', tipoper: 'A', cedula: '' });
    this.telefonosArray.clear();
    this.nombreArchivoFoto.set('');
    this.archivoFoto.set(null);
    this.errorFoto.set('');
    this.mostrarModal(this.modalPersonaElement);
  }

  abrirModificar(persona: PersonaGestion): void {
    this.personasService.obtenerDetalle(persona.codper).subscribe({
      next: (detalle) => {
        this.modoFormulario.set('modificar');
        this.personaEditando.set(persona);
        this.personaForm.reset({
          nombre: detalle.nombre,
          ap: detalle.ap ?? '',
          am: detalle.am ?? '',
          genero: detalle.genero,
          tipoper: detalle.tipoper,
          cedula: detalle.cedula != null ? String(detalle.cedula) : ''
        });
        this.telefonosArray.clear();
        for (const telefono of detalle.telefonos ?? []) {
          this.telefonosArray.push(new FormControl(telefono, { nonNullable: true }));
        }
        this.nombreArchivoFoto.set(detalle.foto ?? '');
        this.archivoFoto.set(null);
        this.errorFoto.set('');
        this.mostrarModal(this.modalPersonaElement);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudo cargar los datos de la persona.');
      }
    });
  }

  agregarTelefono(): void {
    this.telefonosArray.push(new FormControl('', { nonNullable: true }));
  }

  quitarTelefono(indice: number): void {
    this.telefonosArray.removeAt(indice);
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    this.errorFoto.set('');

    if (!archivo) return;

    if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
      this.nombreArchivoFoto.set('');
      this.archivoFoto.set(null);
      this.errorFoto.set('La fotografía debe ser un archivo JPG, JPEG o PNG.');
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      this.nombreArchivoFoto.set('');
      this.archivoFoto.set(null);
      this.errorFoto.set('La fotografía no debe superar los 5 MB.');
      return;
    }

    this.nombreArchivoFoto.set(archivo.name);
    this.archivoFoto.set(archivo);
  }

  abrirAsignar(persona: PersonaGestion): void {
    this.modoUsuario.set('asignar');
    this.personaUsuario.set(persona);
    this.usuarioForm.reset();
    this.mostrarModal(this.modalUsuarioElement);
  }

  abrirModificarAcceso(persona: PersonaGestion): void {
    this.personasService.obtenerDetalle(persona.codper).subscribe({
      next: (detalle) => {
        this.modoUsuario.set('modificar');
        this.personaUsuario.set(persona);
        this.usuarioForm.reset({
          login: detalle.login ?? '',
          password: '',
          repetir: ''
        });
        this.mostrarModal(this.modalUsuarioElement);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudo cargar los datos de acceso.');
      }
    });
  }

  cerrarModalUsuario(): void {
    this.cerrarModal(this.modalUsuarioElement);
  }

  nombrePersonaUsuario(): string {
    const persona = this.personaUsuario();
    if (!persona) return '';
    return [persona.nombre, persona.ap, persona.am]
      .filter(texto => texto && texto.trim() !== '')
      .join(' ');
  }

  pedirConfirmacionUsuario(): void {
    if (this.usuarioForm.invalid || this.guardandoUsuario()) return;

    const { login, password, repetir } = this.usuarioForm.getRawValue();
    const loginLimpio = (login ?? '').trim();

    if (loginLimpio === '') {
      this.mostrarAviso('Dato no válido', 'El nombre de usuario es obligatorio.', 'error');
      return;
    }

    if (loginLimpio.length > 15) {
      this.mostrarAviso('Dato no válido', 'El nombre de usuario no puede superar los 15 caracteres.', 'error');
      return;
    }

    if (!password) {
      this.mostrarAviso('Dato no válido', 'La contraseña es obligatoria.', 'error');
      return;
    }

    if (password !== repetir) {
      this.mostrarAviso('Dato no válido', 'Las contraseñas no coinciden.', 'error');
      return;
    }

    this.propositoConfirmar.set('usuario');
    this.preguntaConfirmar.set(
      this.modoUsuario() === 'asignar'
        ? '¿Desea guardar los datos de acceso..?'
        : '¿Desea modificar la contraseña..?'
    );
    this.mostrarModal(this.modalConfirmarElement);
  }

  ejecutarGuardadoUsuario(): void {
    const persona = this.personaUsuario();
    if (!persona || this.usuarioForm.invalid || this.guardandoUsuario()) return;

    const { login, password, repetir } = this.usuarioForm.getRawValue();
    const loginLimpio = (login ?? '').trim();
    if (loginLimpio === '' || !password || password !== repetir) return;

    this.guardandoUsuario.set(true);

    if (this.modoUsuario() === 'asignar') {
      this.usuariosService.asignar(persona.codper, loginLimpio, password).subscribe({
        next: () => this.usuarioGuardadoOk('Acceso asignado', 'El usuario se asignó correctamente.'),
        error: (err: HttpErrorResponse) => {
          this.guardandoUsuario.set(false);
          this.mostrarErrorSesion(err, 'No se pudo asignar el usuario.');
        }
      });
      return;
    }

    this.usuariosService.modificarPassword(persona.codper, password).subscribe({
      next: () => this.usuarioGuardadoOk('Contraseña modificada', 'La contraseña se modificó correctamente.'),
      error: (err: HttpErrorResponse) => {
        this.guardandoUsuario.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar la contraseña.');
      }
    });
  }

  private usuarioGuardadoOk(titulo: string, mensaje: string): void {
    this.guardandoUsuario.set(false);
    this.cerrarModal(this.modalUsuarioElement);
    this.buscar();
    this.mostrarAviso(titulo, mensaje, 'exito');
  }

  pedirConfirmacion(): void {
    if (this.personaForm.invalid || this.guardando()) return;

    this.propositoConfirmar.set('persona');
    this.preguntaConfirmar.set(
      this.modoFormulario() === 'nuevo'
        ? '¿Desea registrar a esta persona..?'
        : '¿Desea modificar los datos de esta persona..?'
    );
    this.mostrarModal(this.modalConfirmarElement);
  }

  confirmarGuardado(): void {
    this.ocultarConfirmacion();
    if (this.propositoConfirmar() === 'usuario') {
      this.ejecutarGuardadoUsuario();
    } else {
      this.ejecutarGuardado();
    }
  }

  cancelarConfirmacion(): void {
    this.ocultarConfirmacion();
  }

  private ocultarConfirmacion(): void {
    this.modalService.cerrar(this.modalConfirmarElement);
  }

  ejecutarGuardado(): void {
    if (this.personaForm.invalid || this.guardando()) return;

    const valores = this.personaForm.getRawValue();
    const telefonos = valores.telefonos
      .map(telefono => (telefono ?? '').trim())
      .filter(telefono => telefono !== '');

    const cedulaTexto = (valores.cedula ?? '').trim();
    const datos = {
      cedula: cedulaTexto === '' ? null : Number(cedulaTexto),
      nombre: (valores.nombre ?? '').trim(),
      ap: (valores.ap ?? '').trim() || null,
      am: (valores.am ?? '').trim() || null,
      genero: valores.genero ?? 'M',
      tipoper: valores.tipoper ?? 'A',
      telefonos
    };

    if (datos.cedula !== null && (!Number.isInteger(datos.cedula) || datos.cedula <= 0)) {
      this.mostrarAviso('Dato no válido', 'La cédula debe ser un número positivo.', 'error');
      return;
    }

    for (const telefono of telefonos) {
      if (!/^\d+$/.test(telefono)) {
        this.mostrarAviso('Dato no válido', 'Los teléfonos solo pueden contener números.', 'error');
        return;
      }
    }

    this.guardando.set(true);

    if (this.modoFormulario() === 'nuevo') {
      this.personasService.crear(datos, this.archivoFoto()).subscribe({
        next: () => {
          this.guardando.set(false);
          this.cerrarModal(this.modalPersonaElement);
          this.pagina.set(0);
          this.buscar();
          this.mostrarAviso('Personal registrado', 'La persona se registró correctamente.', 'exito');
        },
        error: (err: HttpErrorResponse) => {
          this.guardando.set(false);
          this.mostrarErrorSesion(err, 'No se pudo registrar a la persona.');
        }
      });
      return;
    }

    const codper = this.personaEditando()?.codper;
    if (codper == null) {
      this.guardando.set(false);
      return;
    }

    this.personasService.modificar(codper, datos).subscribe({
      next: () => {
        const foto = this.archivoFoto();
        if (!foto) {
          this.guardando.set(false);
          this.cerrarModal(this.modalPersonaElement);
          this.buscar();
          this.mostrarAviso('Datos actualizados', 'Los datos se modificaron correctamente.', 'exito');
          return;
        }

        this.personasService.cambiarFoto(codper, foto).subscribe({
          next: () => {
            this.guardando.set(false);
            this.cerrarModal(this.modalPersonaElement);
            this.buscar();
            this.mostrarAviso('Datos actualizados', 'Los datos y la fotografía se modificaron correctamente.', 'exito');
          },
          error: (errFoto: HttpErrorResponse) => {
            this.guardando.set(false);
            this.cerrarModal(this.modalPersonaElement);
            this.buscar();
            this.mostrarErrorSesion(errFoto, 'Los datos se guardaron, pero no se pudo cambiar la fotografía.');
          }
        });
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        this.mostrarErrorSesion(err, 'No se pudo modificar los datos de la persona.');
      }
    });
  }

  abrirConfirmarBaja(persona: PersonaGestion): void {
    this.accionEstado.set('baja');
    this.preguntaEstado.set('Seguro de Eliminar Datos de la Persona ?');
    this.personaEstado.set(persona);
    this.mostrarModal(this.modalEstadoElement);
  }

  abrirConfirmarHabilitar(persona: PersonaGestion): void {
    this.accionEstado.set('habilitar');
    this.preguntaEstado.set('Seguro de Habilitar a la Persona ?');
    this.personaEstado.set(persona);
    this.mostrarModal(this.modalEstadoElement);
  }

  confirmarEstado(): void {
    const persona = this.personaEstado();
    if (!persona || this.procesandoEstado()) return;

    if (this.accionEstado() === 'baja') {
      this.ejecutarBaja(persona);
    } else {
      this.ejecutarHabilitar(persona);
    }
  }

  private ejecutarBaja(persona: PersonaGestion): void {
    this.procesandoEstado.set(true);
    this.personasService.darDeBaja(persona.codper).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Baja registrada', 'La persona fue dada de baja correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo dar de baja a la persona.');
      }
    });
  }

  private ejecutarHabilitar(persona: PersonaGestion): void {
    this.procesandoEstado.set(true);
    this.personasService.habilitar(persona.codper).subscribe({
      next: () => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.buscar();
        this.mostrarAviso('Persona habilitada', 'La persona fue habilitada correctamente.', 'exito');
      },
      error: (err: HttpErrorResponse) => {
        this.procesandoEstado.set(false);
        this.cerrarModal(this.modalEstadoElement);
        this.mostrarErrorSesion(err, 'No se pudo habilitar a la persona.');
      }
    });
  }

  abrirVer(persona: PersonaGestion): void {
    this.personasService.obtenerDetalle(persona.codper).subscribe({
      next: (detalle) => {
        this.detalleVer.set(detalle);
        this.mostrarModal(this.modalVerElement);
      },
      error: (err: HttpErrorResponse) => {
        this.mostrarErrorSesion(err, 'No se pudo cargar los datos de la persona.');
      }
    });
  }

  imprimirDetalle(): void {
    window.print();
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
    const detalle = typeof err.error === 'string' && err.error ? err.error : mensaje;
    this.mostrarAviso('Ocurrió un problema', detalle, 'error');
  }

  ngOnDestroy(): void {
    this.peticionFotos++;
    this.liberarFotos();
  }

  private mostrarModal(elemento?: ElementRef): void {
    this.modalService.mostrar(elemento);
  }

  cerrarModalPersona(): void {
    this.cerrarModal(this.modalPersonaElement);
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
