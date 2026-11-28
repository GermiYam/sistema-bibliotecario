import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Editorial,
  EditorialRequest,
  EditorialesPageResponse
} from '../model/editorial.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class EditorialesService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/editoriales`;

  listarOpciones(): Observable<Editorial[]> {
    return this.http.get<Editorial[]>(`${this.urlApi}/opciones`);
  }

  listar(
    nombre: string,
    estado: string,
    page: number,
    size: number
  ): Observable<EditorialesPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<EditorialesPageResponse>(this.urlApi, { params });
  }

  crear(datos: EditorialRequest): Observable<Editorial> {
    return this.http.post<Editorial>(this.urlApi, datos);
  }

  modificar(code: number, datos: EditorialRequest): Observable<Pick<Editorial, 'nombre'>> {
    return this.http.put<Pick<Editorial, 'nombre'>>(`${this.urlApi}/${code}`, datos);
  }

  darDeBaja(code: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${code}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(code: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${code}/habilitar`, null, {
      responseType: 'text'
    });
  }
}
