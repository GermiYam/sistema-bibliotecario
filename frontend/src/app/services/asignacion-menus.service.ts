import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  FiltroAsignacion,
  MenuAsignacionRol,
  PaginaAsignacion,
  RolAsignacionMenu
} from '../model/asignacion-menus.interface';

@Injectable({ providedIn: 'root' })
export class AsignacionMenusService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl + '/api/asignacion-menus';

  listarRoles(nombre: string, page: number, size: number): Observable<PaginaAsignacion<RolAsignacionMenu>> {
    const params = new HttpParams().set('nombre', nombre.trim()).set('page', page).set('size', size);
    return this.http.get<PaginaAsignacion<RolAsignacionMenu>>(this.urlApi + '/roles', { params });
  }

  listarMenus(codr: number, nombre: string, asignacion: FiltroAsignacion, page: number, size: number): Observable<PaginaAsignacion<MenuAsignacionRol>> {
    const params = new HttpParams()
      .set('nombre', nombre.trim())
      .set('asignacion', asignacion)
      .set('page', page)
      .set('size', size);
    return this.http.get<PaginaAsignacion<MenuAsignacionRol>>(`${this.urlApi}/roles/${codr}/menus`, { params });
  }

  asignar(codr: number, codm: number): Observable<void> {
    return this.http.put<void>(`${this.urlApi}/roles/${codr}/menus/${codm}`, null);
  }

  quitar(codr: number, codm: number): Observable<void> {
    return this.http.delete<void>(`${this.urlApi}/roles/${codr}/menus/${codm}`);
  }
}
