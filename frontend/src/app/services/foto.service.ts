import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { FOTO_POR_DEFECTO } from '../core/constantes';

@Injectable({
  providedIn: 'root'
})
export class FotoService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/personas`;

  readonly FOTO_DEFAULT = FOTO_POR_DEFECTO;
  readonly fotoUrl = signal<string>(this.FOTO_DEFAULT);

  private objectUrl: string | null = null;

  private ultimaPeticion = 0;

  cargar(): Observable<void> {
    const peticion = ++this.ultimaPeticion;

    return this.http.get(`${this.urlApi}/foto?v=${Date.now()}`, {
      responseType: 'blob'
    }).pipe(
      tap(blob => {
        if (peticion !== this.ultimaPeticion) return;

        if (blob.type && !blob.type.startsWith('image/')) {
          this.restablecer();
          return;
        }

        this.aplicarBlob(blob);
      }),

      catchError(() => {
        if (peticion === this.ultimaPeticion) {
          this.restablecer();
        }
        return of(void 0);
      }),
      map(() => void 0)
    );
  }

  actualizar(archivo: File): Observable<void> {
    const formData = new FormData();
    formData.append('foto', archivo);

    return this.http.put(`${this.urlApi}/foto`, formData, {
      responseType: 'text'
    }).pipe(map(() => void 0));
  }

  restablecer(): void {
    this.ultimaPeticion++;
    this.revocarObjectUrl();
    this.fotoUrl.set(this.FOTO_DEFAULT);
  }

  private aplicarBlob(blob: Blob): void {
    this.revocarObjectUrl();
    this.objectUrl = URL.createObjectURL(blob);
    this.fotoUrl.set(this.objectUrl);
  }

  private revocarObjectUrl(): void {
    if (!this.objectUrl) return;

    URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
  }
}
