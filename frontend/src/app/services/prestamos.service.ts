import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  EjemplarDisponiblePrestamo,
  EstudiantePrestamo,
  FiltroEstadoPrestamo,
  PrestamoComprobante,
  PrestamoCrearRequest,
  PrestamoCreado,
  PrestamoDetallePageResponse,
  PrestamosPageResponse
} from '../model/prestamo.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PrestamosService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl + '/api/prestamos';

  listar(
    fechaInicio: string,
    fechaFin: string,
    estudiante: string,
    estado: FiltroEstadoPrestamo,
    page: number,
    size: number
  ): Observable<PrestamosPageResponse> {
    let params = new HttpParams()
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    if (fechaInicio) params = params.set('fechaInicio', fechaInicio);
    if (fechaFin) params = params.set('fechaFin', fechaFin);
    if (estudiante.trim()) params = params.set('estudiante', estudiante.trim());

    return this.http.get<PrestamosPageResponse>(this.urlApi, { params });
  }

  listarEstudiantes(): Observable<EstudiantePrestamo[]> {
    return this.http.get<EstudiantePrestamo[]>(
      this.urlApi + '/opciones/estudiantes'
    );
  }

  listarEjemplaresDisponibles(): Observable<EjemplarDisponiblePrestamo[]> {
    return this.http.get<EjemplarDisponiblePrestamo[]>(
      this.urlApi + '/opciones/ejemplares'
    );
  }

  crear(request: PrestamoCrearRequest): Observable<PrestamoCreado> {
    return this.http.post<PrestamoCreado>(this.urlApi, request);
  }

  detalle(codp: number, page: number, size: number): Observable<PrestamoDetallePageResponse> {
    const params = new HttpParams()
      .set('page', page)
      .set('size', size);

    return this.http.get<PrestamoDetallePageResponse>(
      this.urlApi + '/' + codp + '/detalle',
      { params }
    );
  }

  comprobante(codp: number): Observable<PrestamoComprobante> {
    return this.http.get<PrestamoComprobante>(
      this.urlApi + '/' + codp + '/comprobante'
    );
  }

  darDeBaja(codp: number): Observable<string> {
    return this.http.put(this.urlApi + '/' + codp + '/baja', null, {
      responseType: 'text'
    });
  }
}
