import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  DevolucionAnulacion,
  EjemplarDevolucionAnulacion,
  FiltroEstadoAnulacion,
  PaginaAnulacion
} from '../model/anulacion-devolucion.interface';

@Injectable({ providedIn: 'root' })
export class AnulacionDevolucionesService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl + '/api/anulacion-devoluciones';

  listar(
    fechaInicio: string,
    fechaFin: string,
    estudiante: string,
    estado: FiltroEstadoAnulacion,
    page: number,
    size: number
  ): Observable<PaginaAnulacion<DevolucionAnulacion>> {
    let params = new HttpParams()
      .set('estado', estado)
      .set('page', page)
      .set('size', size);
    if (fechaInicio) params = params.set('fechaInicio', fechaInicio);
    if (fechaFin) params = params.set('fechaFin', fechaFin);
    if (estudiante.trim()) params = params.set('estudiante', estudiante.trim());

    return this.http.get<PaginaAnulacion<DevolucionAnulacion>>(
      this.urlApi,
      { params }
    );
  }

  detalle(
    codd: number,
    page: number,
    size: number
  ): Observable<PaginaAnulacion<EjemplarDevolucionAnulacion>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);
    return this.http.get<PaginaAnulacion<EjemplarDevolucionAnulacion>>(
      this.urlApi + '/' + codd + '/detalle',
      { params }
    );
  }

  anular(codd: number): Observable<string> {
    return this.http.put(this.urlApi + '/' + codd + '/anular', null, {
      responseType: 'text'
    });
  }
}
