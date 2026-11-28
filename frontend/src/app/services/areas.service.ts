import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Area, AreaRequest, AreasPageResponse } from '../model/area.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AreasService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/areas`;

  listarOpciones(): Observable<Area[]> {
    return this.http.get<Area[]>(`${this.urlApi}/opciones`);
  }

  listar(
    nombre: string,
    estado: string,
    page: number,
    size: number
  ): Observable<AreasPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<AreasPageResponse>(this.urlApi, { params });
  }

  crear(datos: AreaRequest): Observable<Area> {
    return this.http.post<Area>(this.urlApi, datos);
  }

  modificar(
    coda: number,
    datos: AreaRequest
  ): Observable<Pick<Area, 'nombre'>> {
    return this.http.put<Pick<Area, 'nombre'>>(
      `${this.urlApi}/${coda}`,
      datos
    );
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
