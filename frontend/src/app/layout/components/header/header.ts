import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { AuthService } from '../../../services/auth.service';
import { FotoService } from '../../../services/foto.service';

@Component({
  selector: 'app-layout-header',
  standalone: true,
  templateUrl: './header.html'
})
export class Header {
  readonly authService = inject(AuthService);
  readonly fotoService = inject(FotoService);

  @Input() menuMovilAbierto = false;
  @Output() menuMovilAlternado = new EventEmitter<void>();
  @Output() dialogoUsuarioAlternado = new EventEmitter<void>();

  cambiarRol(nuevoRol: string): void {
    this.authService.seleccionarRol(nuevoRol);
  }

  nombreVisibleRol(rol: string): string {
    const nombres: Record<string, string> = {
      ROLE_ADMIN: 'Administrativo',
      ROLE_USER: 'Lector',
      ROLE_BIBLIOTECARIO: 'Bibliotecario'
    };

    return nombres[rol] ?? rol;
  }
}
