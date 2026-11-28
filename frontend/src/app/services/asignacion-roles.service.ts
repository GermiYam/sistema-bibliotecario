import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { FiltroAsignacion, PaginaAsignacion } from '../model/asignacion-menus.interface';
import { RolAsignacionUsuario, UsuarioAsignacionRol } from '../model/asignacion-roles.interface';

@Injectable({ providedIn: 'root' })
export class AsignacionRolesService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl + '/api/asignacion-roles';

  listarUsuarios(login: string, page: number, size: number): Observable<PaginaAsignacion<UsuarioAsignacionRol>> {
    const params = new HttpParams().set('login', login.trim()).set('page', page).set('size', size);
    return this.http.get<PaginaAsignacion<UsuarioAsignacionRol>>(this.urlApi + '/usuarios', { params });
  }

  listarRoles(login: string, nombre: string, asignacion: FiltroAsignacion, page: number, size: number): Observable<PaginaAsignacion<RolAsignacionUsuario>> {
    const params = new HttpParams()
      .set('nombre', nombre.trim())
      .set('asignacion', asignacion)
      .set('page', page)
      .set('size', size);
    const loginCodificado = encodeURIComponent(login);
    return this.http.get<PaginaAsignacion<RolAsignacionUsuario>>(`${this.urlApi}/usuarios/${loginCodificado}/roles`, { params });
  }

  asignar(login: string, codr: number): Observable<void> {
    return this.http.put<void>(`${this.urlApi}/usuarios/${encodeURIComponent(login)}/roles/${codr}`, null);
  }

  quitar(login: string, codr: number): Observable<void> {
    return this.http.delete<void>(`${this.urlApi}/usuarios/${encodeURIComponent(login)}/roles/${codr}`);
  }
}
