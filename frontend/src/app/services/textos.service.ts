import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Texto, TextoRequest, TextosPageResponse } from '../model/texto.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class TextosService {
  private readonly http = inject(HttpClient);

  private readonly urlApi = `${environment.apiUrl}/api/textos`;

  listar(
    filtro: string,
    estado: string,
    code: number | null,
    coda: number | null,
    codtipo: number | null,
    page: number,
    size: number
  ): Observable<TextosPageResponse> {
    let params = new HttpParams()
      .set('filtro', filtro)
      .set('estado', estado)
      .set('page', page)
      .set('size', size);

    if (code != null) {
      params = params.set('code', code);
    }

    if (coda != null) {
      params = params.set('coda', coda);
    }

    if (codtipo != null) {
      params = params.set('codtipo', codtipo);
    }

    return this.http.get<TextosPageResponse>(this.urlApi, { params });
  }

  obtener(codt: number): Observable<Texto> {
    return this.http.get<Texto>(`${this.urlApi}/${codt}`);
  }

  crear(
    datos: TextoRequest,
    documentos: Map<number, File>
  ): Observable<Texto> {
    return this.http.post<Texto>(
      this.urlApi,
      this.construirFormData(datos, documentos)
    );
  }

  actualizar(
    codt: number,
    datos: TextoRequest,
    documentos: Map<number, File>
  ): Observable<Texto> {
    return this.http.put<Texto>(
      `${this.urlApi}/${codt}`,
      this.construirFormData(datos, documentos)
    );
  }

  darDeBaja(codt: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codt}/baja`, null, {
      responseType: 'text'
    });
  }

  habilitar(codt: number): Observable<string> {
    return this.http.put(`${this.urlApi}/${codt}/habilitar`, null, {
      responseType: 'text'
    });
  }

  private construirFormData(
    datos: TextoRequest,
    documentos: Map<number, File>
  ): FormData {
    const formData = new FormData();

    formData.append(
      'texto',
      new Blob([JSON.stringify(datos)], { type: 'application/json' })
    );

    for (const [codtipo, archivo] of documentos) {
      formData.append(`documento_${codtipo}`, archivo, archivo.name);
    }

    return formData;
  }
}
