import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  BusquedaEjemplaresDigitalesPage,
  FiltrosBusquedaDigital
} from '../model/busqueda-ejemplares-digitales.interface';

@Injectable({ providedIn: 'root' })
export class BusquedaEjemplaresDigitalesService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = `${environment.apiUrl}/api/busqueda`;

  buscar(filtros: FiltrosBusquedaDigital): Observable<BusquedaEjemplaresDigitalesPage> {
    let params = new HttpParams()
      .set('titulo', filtros.titulo.trim())
      .set('autor', filtros.autor.trim())
      .set('page', filtros.page)
      .set('size', filtros.size);
    if (filtros.coda !== null) params = params.set('coda', filtros.coda);
    if (filtros.code !== null) params = params.set('code', filtros.code);
    if (filtros.codtipo !== null) params = params.set('codtipo', filtros.codtipo);
    return this.http.get<BusquedaEjemplaresDigitalesPage>(this.urlApi, { params });
  }

  obtenerDocumento(codt: number, codtipo: number): Observable<Blob> {
    return this.http.get(`${this.urlApi}/${codt}/documentos/${codtipo}`, {
      responseType: 'blob'
    });
  }
}
