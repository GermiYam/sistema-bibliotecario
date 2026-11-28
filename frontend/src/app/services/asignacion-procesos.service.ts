import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  FiltroAsignacionProceso,
  MenuAsignacionProceso,
  PaginaAsignacion,
  ProcesoAsignacionMenu
} from '../model/asignacion-procesos.interface';

@Injectable({ providedIn: 'root' })
export class AsignacionProcesosService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = environment.apiUrl + '/api/asignacion-procesos';

  listarMenus(
    nombre: string,
    page: number,
    size: number
  ): Observable<PaginaAsignacion<MenuAsignacionProceso>> {
    const params = new HttpParams()
      .set('nombre', nombre.trim())
      .set('page', page)
      .set('size', size);
    return this.http.get<PaginaAsignacion<MenuAsignacionProceso>>(
      this.urlApi + '/menus',
      { params }
    );
  }

  listarProcesos(
    codm: number,
    nombre: string,
    asignacion: FiltroAsignacionProceso,
    page: number,
    size: number
  ): Observable<PaginaAsignacion<ProcesoAsignacionMenu>> {
    const params = new HttpParams()
      .set('nombre', nombre.trim())
      .set('asignacion', asignacion)
      .set('page', page)
      .set('size', size);
    return this.http.get<PaginaAsignacion<ProcesoAsignacionMenu>>(
      this.urlApi + '/menus/' + codm + '/procesos',
      { params }
    );
  }

  asignar(codm: number, codp: number): Observable<void> {
    return this.http.put<void>(
      this.urlApi + '/menus/' + codm + '/procesos/' + codp,
      null
    );
  }

  quitar(codm: number, codp: number): Observable<void> {
    return this.http.delete<void>(
      this.urlApi + '/menus/' + codm + '/procesos/' + codp
    );
  }
}
