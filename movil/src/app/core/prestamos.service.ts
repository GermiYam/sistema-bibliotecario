import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { PrestamoDetalle, PrestamoResumen } from './prestamo.models';

@Injectable({ providedIn: 'root' })
export class PrestamosService {
  private readonly urlApi = `${environment.apiUrl}/api/prestamos/mios`;

  constructor(private readonly http: HttpClient) {}

  listar(): Observable<PrestamoResumen[]> {
    return this.http.get<PrestamoResumen[]>(this.urlApi);
  }

  detalle(codp: number): Observable<PrestamoDetalle[]> {
    return this.http.get<PrestamoDetalle[]>(`${this.urlApi}/${codp}`);
  }
}
