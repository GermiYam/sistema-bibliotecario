import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Autor,
  AutorDetalle,
  AutorRequest,
  AutoresPageResponse
} from '../model/autor.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AutoresService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/autores`;

  listarOpciones(): Observable<Autor[]> {
    return this.http.get<Autor[]>(`${this.urlApi}/opciones`);
  }

  listar(
    nombre: string,
    estado: string,
    page: number,
    size: number
  ): Observable<AutoresPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<AutoresPageResponse>(this.urlApi, { params });
  }

  obtener(coda: number): Observable<AutorDetalle> {
    return this.http.get<AutorDetalle>(`${this.urlApi}/${coda}`);
  }

  crear(datos: AutorRequest): Observable<Autor> {
    return this.http.post<Autor>(this.urlApi, datos);
  }

  modificar(coda: number, datos: AutorRequest): Observable<AutorDetalle> {
    return this.http.put<AutorDetalle>(`${this.urlApi}/${coda}`, datos);
  }

  darDeBaja(coda: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${coda}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(coda: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${coda}/habilitar`, null, {
      responseType: 'text'
    });
  }
}
