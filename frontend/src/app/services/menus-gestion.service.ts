import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { MenuGestion, MenuRequest, MenusPageResponse } from '../model/menu-gestion.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MenusGestionService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/menus`;

  listar(
    nombre: string,
    estado: string,
    page: number,
    size: number
  ): Observable<MenusPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<MenusPageResponse>(`${this.urlApi}/gestion`, { params });
  }

  crear(datos: MenuRequest): Observable<MenuGestion> {
    return this.http.post<MenuGestion>(this.urlApi, datos);
  }

  modificar(
    codm: number,
    datos: MenuRequest
  ): Observable<Pick<MenuGestion, 'nombre'>> {
    return this.http.put<Pick<MenuGestion, 'nombre'>>(
      `${this.urlApi}/${codm}`,
      datos
    );
  }

  darDeBaja(codm: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codm}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(codm: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codm}/habilitar`, null, {
      responseType: 'text'
    });
  }
}
