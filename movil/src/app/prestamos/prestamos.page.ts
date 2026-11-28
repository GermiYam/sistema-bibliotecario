import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import {
  IonAccordion,
  IonAccordionGroup,
  IonBadge,
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonTitle,
  IonToolbar
} from '@ionic/angular';
import { AuthService } from '../core/auth.service';
import { PrestamoDetalle, PrestamoResumen } from '../core/prestamo.models';
import { PrestamosService } from '../core/prestamos.service';

@Component({
  selector: 'app-prestamos',
  standalone: true,
  imports: [
    IonAccordion,
    IonAccordionGroup,
    IonBadge,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonSpinner,
    IonTitle,
    IonToolbar
  ],
  templateUrl: './prestamos.page.html',
  styleUrl: './prestamos.page.scss'
})
export class PrestamosPage {
  readonly auth = inject(AuthService);
  private readonly prestamosService = inject(PrestamosService);
  private readonly router = inject(Router);

  readonly prestamos = signal<PrestamoResumen[]>([]);
  readonly detalles = signal<Record<number, PrestamoDetalle[]>>({});
  readonly cargandoDetalle = signal<Record<number, boolean>>({});
  readonly errorDetalle = signal<Record<number, string>>({});
  readonly cargando = signal(true);
  readonly error = signal('');

  constructor() {
    this.cargarPrestamos();
  }

  cargarPrestamos(): void {
    this.cargando.set(true);
    this.error.set('');
    this.prestamosService.listar().subscribe({
      next: prestamos => {
        this.prestamos.set(prestamos);
        this.cargando.set(false);
      },
      error: (err: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(err.status === 0
          ? 'No se pudo conectar con la biblioteca. Comprueba la conexión e inténtalo de nuevo.'
          : 'No se pudieron cargar tus préstamos. Inténtalo de nuevo.');
      }
    });
  }

  seleccionarPrestamo(event: Event): void {
    const valor = (event as CustomEvent<{ value?: string | number | string[] }>).detail?.value;
    const seleccionado = Array.isArray(valor) ? valor[0] : valor;
    const codp = Number(seleccionado);
    if (Number.isInteger(codp) && codp > 0) this.cargarDetalle(codp);
  }

  cargarDetalle(codp: number): void {
    if (Object.hasOwn(this.detalles(), codp) || this.cargandoDetalle()[codp]) return;
    this.cargandoDetalle.update(actual => ({ ...actual, [codp]: true }));
    this.prestamosService.detalle(codp).subscribe({
      next: ejemplares => {
        this.detalles.update(actual => ({ ...actual, [codp]: ejemplares }));
        this.errorDetalle.update(actual => this.sinClave(actual, codp));
        this.cargandoDetalle.update(actual => ({ ...actual, [codp]: false }));
      },
      error: () => {
        this.errorDetalle.update(actual => ({
          ...actual,
          [codp]: 'No se pudo cargar el detalle de este préstamo.'
        }));
        this.cargandoDetalle.update(actual => ({ ...actual, [codp]: false }));
      }
    });
  }

  reintentarDetalle(codp: number): void {
    this.errorDetalle.update(actual => this.sinClave(actual, codp));
    this.cargarDetalle(codp);
  }

  estadoPrestamo(estado: number): string {
    return estado === 1 ? 'Activo' : 'Anulado';
  }

  tipoPrestamo(tipo: number): string {
    return tipo === 1 ? 'En sala' : tipo === 2 ? 'Domicilio' : 'No especificado';
  }

  estadoEjemplar(estado: number): string {
    return estado === 1 ? 'Prestado' : 'Devuelto';
  }

  fecha(fecha: string | null): string {
    if (!fecha) return 'Sin fecha';
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  cerrarSesion(): void {
    this.auth.cerrarSesion();
    void this.router.navigateByUrl('/login');
  }

  private sinClave<T>(registro: Record<number, T>, codp: number): Record<number, T> {
    const copia = { ...registro };
    delete copia[codp];
    return copia;
  }
}
