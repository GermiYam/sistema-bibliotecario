import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Tipo, TipoRequest, TiposPageResponse } from '../model/tipo.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TiposService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/tipos`;

  listarOpciones(): Observable<Tipo[]> {
    return this.http.get<Tipo[]>(`${this.urlApi}/opciones`);
  }

  listar(
    nombre: string,
    estado: string,
    page: number,
    size: number
  ): Observable<TiposPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<TiposPageResponse>(this.urlApi, { params });
  }

  crear(datos: TipoRequest): Observable<Tipo> {
    return this.http.post<Tipo>(this.urlApi, datos);
  }

  modificar(codtipo: number, datos: TipoRequest): Observable<Pick<Tipo, 'nombre' | 'sw'>> {
    return this.http.put<Pick<Tipo, 'nombre' | 'sw'>>(`${this.urlApi}/${codtipo}`, datos);
  }

  darDeBaja(codtipo: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codtipo}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(codtipo: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codtipo}/habilitar`, null, {
      responseType: 'text'
    });
  }
}
