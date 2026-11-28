import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { Menu } from '../../../model/menu.interface';

@Component({
  selector: 'app-layout-sidebar',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './sidebar.html'
})
export class Sidebar {
  readonly authService = inject(AuthService);

  @Input() menuMovilAbierto = false;
  @Input() grupoMenuAbierto: string | null = null;
  @Input() menus: Menu[] = [];
  @Output() menuMovilCerrado = new EventEmitter<void>();
  @Output() grupoMenuAlternado = new EventEmitter<string>();
  @Output() grupoMenuSeleccionado = new EventEmitter<string>();

  iconoMenu(nombreMenu: string): string {
    const iconos: Record<string, string> = {
      'seguridad y accesos': 'bi bi-shield-lock-fill',
      'catálogo de libros': 'bi bi-book-half',
      'circulación y préstamos': 'bi bi-arrow-left-right',
      'consultas y búsquedas': 'bi bi-search'
    };

    return iconos[nombreMenu.trim().toLocaleLowerCase('es-ES')] ?? 'bi bi-folder-fill';
  }
}
