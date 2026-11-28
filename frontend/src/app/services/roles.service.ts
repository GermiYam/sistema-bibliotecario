import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Rol, RolRequest, RolesPageResponse } from '../model/rol.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RolesService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/roles`;

  listar(
    nombre: string,
    estado: string,
    page: number,
    size: number
  ): Observable<RolesPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<RolesPageResponse>(this.urlApi, { params });
  }

  crear(datos: RolRequest): Observable<Rol> {
    return this.http.post<Rol>(this.urlApi, datos);
  }

  modificar(
    codr: number,
    datos: RolRequest
  ): Observable<Pick<Rol, 'nombre'>> {
    return this.http.put<Pick<Rol, 'nombre'>>(
      `${this.urlApi}/${codr}`,
      datos
    );
  }

  darDeBaja(codr: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codr}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(codr: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codr}/habilitar`, null, {
      responseType: 'text'
    });
  }
}
