import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  PersonaCrear,
  PersonaDetalle,
  PersonasPageResponse
} from '../model/persona.interface';
import { environment } from '../../environments/environment';
import { FOTO_POR_DEFECTO } from '../core/constantes';

@Injectable({
  providedIn: 'root'
})
export class PersonasService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/personas`;

  readonly FOTO_DEFAULT = FOTO_POR_DEFECTO;

  buscarParaGestion(
    nombre: string,
    tipoper: string,
    estado: string,
    page: number,
    size: number
  ): Observable<PersonasPageResponse> {
    const params = new HttpParams()
      .set('nombre', nombre)
      .set('tipoper', tipoper)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    return this.http.get<PersonasPageResponse>(`${this.urlApi}/gestion`, { params });
  }

  obtenerDetalle(codper: number): Observable<PersonaDetalle> {
    return this.http.get<PersonaDetalle>(`${this.urlApi}/${codper}/detalle`);
  }

  crear(datos: PersonaCrear, foto: File | null): Observable<PersonaDetalle> {
    const formData = new FormData();
    formData.append(
      'datos',
      new Blob([JSON.stringify(datos)], { type: 'application/json' })
    );
    if (foto) {
      formData.append('foto', foto);
    }

    return this.http.post<PersonaDetalle>(this.urlApi, formData);
  }

  modificar(codper: number, datos: PersonaCrear): Observable<PersonaDetalle> {
    return this.http.put<PersonaDetalle>(`${this.urlApi}/${codper}`, datos);
  }

  darDeBaja(codper: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codper}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(codper: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codper}/habilitar`, null, {
      responseType: 'text'
    });
  }

  obtenerFoto(codper: number): Observable<Blob> {
    return this.http.get(`${this.urlApi}/foto/${codper}?v=${Date.now()}`, {
      responseType: 'blob'
    });
  }

  cambiarFoto(codper: number, archivo: File): Observable<string> {
    const formData = new FormData();
    formData.append('foto', archivo);

    return this.http.put(`${this.urlApi}/foto/${codper}`, formData, {
      responseType: 'text'
    });
  }
}
