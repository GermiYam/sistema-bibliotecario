import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Ejemplar, EjemplaresPageResponse } from '../model/ejemplar.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EjemplaresService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = `${environment.apiUrl}/api/ejemplares`;

  listar(
    codt: number,
    estado: '1' | '0',
    page: number,
    size: number
  ): Observable<EjemplaresPageResponse> {
    const params = new HttpParams()
      .set('codt', codt)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<EjemplaresPageResponse>(this.urlApi, { params });
  }

  crear(codt: number, codinv: number): Observable<string> {
    const params = new HttpParams().set('codt', codt);
    return this.http.post(`${this.urlApi}`, { codinv }, {
      params,
      responseType: 'text'
    });
  }

  modificarCodigo(codinv: number, codinvNuevo: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codinv}/codigo`, { codinvNuevo }, {
      responseType: 'text'
    });
  }

  darDeBaja(codinv: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codinv}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(codinv: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codinv}/habilitar`, null, {
      responseType: 'text'
    });
  }
}
