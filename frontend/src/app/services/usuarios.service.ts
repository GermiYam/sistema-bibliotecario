import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/personas`;

  asignar(codper: number, login: string, password: string): Observable<string> {
    return this.http.post(`${this.urlApi}/${codper}/usuario`, { login, password }, {
      responseType: 'text'
    });
  }

  modificarPassword(codper: number, password: string): Observable<string> {
    return this.http.put(`${this.urlApi}/${codper}/usuario/password`, { password }, {
      responseType: 'text'
    });
  }
}
