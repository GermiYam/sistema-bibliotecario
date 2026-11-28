import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Menu } from '../model/menu.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class MenuService {
  private readonly http = inject(HttpClient);
  private readonly urlApi = `${environment.apiUrl}/api/menus`;

  readonly menus = signal<Menu[]>([]);

  obtenerMenusPorRol(rol: string): Observable<Menu[]> {
    const params = new HttpParams().set('rol', rol);
    return this.http.get<Menu[]>(this.urlApi, { params });
  }

  actualizarMenus(menus: Menu[]): void {
    this.menus.set(menus);
  }

  limpiarMenus(): void {
    this.menus.set([]);
  }
}
