import { Component, effect, inject, signal, ViewChild, ElementRef, ViewEncapsulation } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { EMPTY, catchError, map, switchMap } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { FotoService } from '../services/foto.service';
import { MenuService } from '../services/menu.service';
import { Menu } from '../model/menu.interface';
import { ModalService } from '../core/modal.service';
import { Header } from './components/header/header';
import { Sidebar } from './components/sidebar/sidebar';
import { BusquedaEjemplaresDigitales } from '../features/busqueda-ejemplares-digitales/busqueda-ejemplares-digitales';

const ROLES_POR_RUTA: readonly { prefijo: string; roles: readonly string[] }[] = [
  { prefijo: '/usuarios', roles: ['ROLE_ADMIN'] },
  { prefijo: '/roles', roles: ['ROLE_ADMIN'] },
  { prefijo: '/menus', roles: ['ROLE_ADMIN'] },
  { prefijo: '/areas', roles: ['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'] },
  { prefijo: '/editoriales', roles: ['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'] },
  { prefijo: '/tipos', roles: ['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'] },
  { prefijo: '/autores', roles: ['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'] }
];

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, ReactiveFormsModule, Header, Sidebar, BusquedaEjemplaresDigitales],
  templateUrl: './layout.html',
  styleUrl: './layout.css',
  encapsulation: ViewEncapsulation.None
})
export class Layout {
  readonly authService = inject(AuthService);
  readonly fotoService = inject(FotoService);
  private readonly menuService = inject(MenuService);
  private readonly modalService = inject(ModalService);
  private readonly router = inject(Router);

  @ViewChild('loginModal') loginModalElement!: ElementRef;
  @ViewChild('fotoModal') fotoModalElement!: ElementRef;
  @ViewChild('notificacionModal') notificacionModalElement!: ElementRef;

  loginForm = new FormGroup({
    username: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required)
  });

  mostrarDialogoUsuario = signal<boolean>(false);

  nombreArchivoFoto = signal<string>('');
  archivoFotoSeleccionado = signal<File | null>(null);
  errorFoto = signal<string>('');

  menuMovilAbierto = signal<boolean>(false);
  grupoMenuAbierto = signal<string | null>(null);
  menus = signal<Menu[]>([]);

  tituloNotificacion = signal<string>('');
  mensajeNotificacion = signal<string>('');
  tipoNotificacion = signal<'exito' | 'error'>('exito');

  private readonly cargarMenusPorRol = effect((onCleanup) => {
    const conectado = this.authService.estaConectado();
    const rol = this.authService.rolSeleccionado();

    if (!conectado) {
      this.menus.set([]);
      this.menuService.limpiarMenus();
      return;
    }

    if (!rol) {
      const menuConsulta: Menu = {
        codm: -1,
        nombre: 'Consultas y Búsquedas',
        procesos: [{
          codp: -1,
          nombre: 'Búsqueda de Ejemplares Digitales',
          enlace: '/busqueda',
          estado: 1
        }]
      };
      this.menuService.limpiarMenus();
      this.menus.set([menuConsulta]);
      return;
    }

    let solicitudActiva = true;
    const solicitud = this.menuService.obtenerMenusPorRol(rol).subscribe({
      next: (menus) => {
        if (solicitudActiva) {
          this.menuService.actualizarMenus(menus);
          this.menus.set(menus);
        }
      },
      error: (err) => {
        if (!solicitudActiva) return;

        this.menuService.limpiarMenus();
        this.menus.set([]);

        if (err.status === 401) {
          this.mostrarNotificacion(
            'Sesión expirada',
            'Tu sesión ya no es válida. Inicia sesión nuevamente.',
            'error'
          );
        } else if (err.status === 403) {
          this.mostrarNotificacion(
            'Acceso no autorizado',
            'No tienes permisos para consultar los menús de este rol.',
            'error'
          );
        } else {
          this.mostrarNotificacion(
            'No se pudieron cargar los menús',
            'Intenta nuevamente en unos momentos.',
            'error'
          );
        }
      }
    });

    onCleanup(() => {
      solicitudActiva = false;
      solicitud.unsubscribe();
    });
  });

  private readonly redirigirSinPermiso = effect(() => {
    const conectado = this.authService.estaConectado();
    const rol = this.authService.rolSeleccionado();
    const url = this.router.url;

    const permiso = ROLES_POR_RUTA.find(item => url.startsWith(item.prefijo));

    if (!permiso) return;
    if (conectado && permiso.roles.includes(rol)) return;

    this.router.navigate(['/']);
  });

  private readonly cargarFotoPorCedula = effect((onCleanup) => {
    const conectado = this.authService.estaConectado();

    if (!conectado) {
      this.fotoService.restablecer();
      return;
    }

    const solicitud = this.fotoService.cargar().subscribe();

    onCleanup(() => solicitud.unsubscribe());
  });

  abrirModalFoto(): void {
    this.nombreArchivoFoto.set('');
    this.archivoFotoSeleccionado.set(null);
    this.errorFoto.set('');

    this.mostrarDialogoUsuario.set(false);
    this.modalService.mostrar(this.fotoModalElement);
  }

  cerrarModalFoto(): void {
    this.modalService.cerrar(this.fotoModalElement);
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = '';
    this.errorFoto.set('');

    if (!archivo) return;

    const vaciar = () => {
      this.nombreArchivoFoto.set('');
      this.archivoFotoSeleccionado.set(null);
    };

    // Validaciones básicas para mejorar la experiencia. El backend mantiene las suyas.
    if (!['image/jpeg', 'image/png'].includes(archivo.type)) {
      vaciar();
      this.errorFoto.set('La fotografía debe ser un archivo JPG, JPEG o PNG.');
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      vaciar();
      this.errorFoto.set('La fotografía no debe superar los 5 MB.');
      return;
    }

    this.nombreArchivoFoto.set(archivo.name);
    this.archivoFotoSeleccionado.set(archivo);
  }

  // MODIFICAR: sube la foto y recarga la imagen sin tocar login, /auth/me ni el token
  confirmarFoto(): void {
    const archivo = this.archivoFotoSeleccionado();
    if (!archivo) return;

    this.fotoService.actualizar(archivo).subscribe({
      next: () => {
        this.fotoService.cargar().subscribe();
        this.cerrarModalFoto();
        this.mostrarNotificacion(
          'Fotografía actualizada',
          'Tu fotografía de perfil se actualizó correctamente.',
          'exito',
          350
        );
      },
      error: (err: HttpErrorResponse) => {
        this.cerrarModalFoto();
        this.mostrarNotificacion(
          err.status === 401 ? 'Sesión expirada' : 'No se pudo actualizar la fotografía',
          err.status === 401
            ? 'La sesión no es válida. Inicia sesión nuevamente.'
            : err.error?.message || 'Intente nuevamente en unos momentos.',
          'error',
          350
        );
      }
    });
  }

  toggleDialogoUsuario(): void {
    this.mostrarDialogoUsuario.update(valor => !valor);
  }

  alternarMenuMovil(): void {
    this.menuMovilAbierto.update(abierto => !abierto);
  }

  cerrarMenuMovil(): void {
    this.menuMovilAbierto.set(false);
  }

  alternarGrupoMenu(nombreGrupo: string): void {
    this.grupoMenuAbierto.update(grupoActual =>
      grupoActual === nombreGrupo ? null : nombreGrupo
    );
  }

  seleccionarGrupoMenu(nombreGrupo: string): void {
    this.grupoMenuAbierto.set(nombreGrupo);
  }

  accionBotonSesion(): void {
    if (this.authService.estaConectado()) {
      this.authService.logout();
      this.mostrarDialogoUsuario.set(false);
      this.mostrarNotificacion(
        'Sesión cerrada',
        'Sesión cerrada correctamente.',
        'exito'
      );
    } else {
      this.mostrarDialogoUsuario.set(false);
      this.abrirModalLogin();
    }
  }

  abrirModalLogin(): void {
    this.loginForm.reset();
    this.modalService.mostrar(this.loginModalElement);
  }

  cerrarModalLogin(): void {
    this.modalService.cerrar(this.loginModalElement);
  }

  mostrarNotificacion(
    titulo: string,
    mensaje: string,
    tipo: 'exito' | 'error',
    retraso = 0
  ): void {
    this.tituloNotificacion.set(titulo);
    this.mensajeNotificacion.set(mensaje);
    this.tipoNotificacion.set(tipo);

    setTimeout(() => this.modalService.mostrar(this.notificacionModalElement), retraso);
  }

  cerrarModalNotificacion(): void {
    this.modalService.cerrar(this.notificacionModalElement);
  }

  enviarLogin(): void {
    if (this.loginForm.invalid) return;

    const user = this.loginForm.value.username || '';
    const pass = this.loginForm.value.password || '';

    this.authService
      .getLogin(user, pass)
      .pipe(
        switchMap(resp =>
          this.authService.getRoles(resp.token).pipe(
            map(roles => ({ resp, roles })),
            catchError((err: HttpErrorResponse) => {
              this.cerrarModalLogin();
              this.mostrarNotificacion(
                err.status === 401 ? 'Sesión no válida' : 'No se pudo cargar la sesión',
                err.status === 401
                  ? 'La sesión no es válida. Intente iniciar sesión nuevamente.'
                  : 'No se pudieron cargar los permisos del usuario. Intente nuevamente.',
                'error',
                350
              );
              return EMPTY;
            })
          )
        )
      )
      .subscribe({
        next: ({ resp, roles }) => {
          this.authService.establecerSesion(resp, resp.token, roles);
          this.cerrarModalLogin();
          if (roles.length === 0) {
            void this.router.navigate(['/busqueda']);
          }
          this.mostrarNotificacion(
            'Conexión exitosa',
            resp.mensaje || 'Inicio de sesión exitoso.',
            'exito',
            350
          );
        },
        error: (err: HttpErrorResponse) => {
          this.cerrarModalLogin();
          this.mostrarNotificacion(
            'No se pudo iniciar sesión',
            err.status === 401
              ? 'Usuario o contraseña incorrectos.'
              : err.error?.message || 'Error de conexión con el servidor.',
            'error',
            350
          );
        }
      });
  }
}
