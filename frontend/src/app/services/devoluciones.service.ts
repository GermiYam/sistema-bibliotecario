import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ClasificacionDevolucion,
  DevolucionCreada,
  EjemplarDevolucion,
  GuardarDevolucionRequest,
  PaginaDevoluciones,
  PrestamoDevolucion
} from '../model/devolucion.interface';

@Injectable({ providedIn: 'root' })
export class DevolucionesService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl + '/api/devoluciones';

  listar(
    fechaInicio: string,
    fechaFin: string,
    estudiante: string,
    codp: number | null,
    clasificacion: ClasificacionDevolucion,
    page: number,
    size: number
  ): Observable<PaginaDevoluciones<PrestamoDevolucion>> {
    let params = new HttpParams()
      .set('clasificacion', clasificacion)
      .set('page', page)
      .set('size', size);

    if (fechaInicio) params = params.set('fechaInicio', fechaInicio);
    if (fechaFin) params = params.set('fechaFin', fechaFin);
    if (estudiante.trim()) params = params.set('estudiante', estudiante.trim());
    if (codp !== null) params = params.set('codp', codp);

    return this.http.get<PaginaDevoluciones<PrestamoDevolucion>>(
      this.urlApi,
      { params }
    );
  }

  detalle(
    codp: number,
    page: number,
    size: number
  ): Observable<PaginaDevoluciones<EjemplarDevolucion>> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);
    return this.http.get<PaginaDevoluciones<EjemplarDevolucion>>(
      this.urlApi + '/' + codp + '/detalle',
      { params }
    );
  }

  guardar(request: GuardarDevolucionRequest): Observable<DevolucionCreada> {
    return this.http.post<DevolucionCreada>(this.urlApi, request);
  }
}
