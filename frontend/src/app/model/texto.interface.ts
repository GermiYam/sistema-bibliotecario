import { Area } from './area.interface';
import { Autor } from './autor.interface';
import { Editorial } from './editorial.interface';
import { Tipo } from './tipo.interface';

export interface Texto {
  codt: number;
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  estado: number;
  area: Area;
  editorial: Editorial;
  autores: Autor[];
  tipos: Tipo[];
}

export interface TextoRequest {
  titulo: string;
  resumen: string | null;
  isbn: string | null;
  edicion: number | null;
  fechapub: string | null;
  code: number;
  coda: number;
  codtipos: number[];
  autores: number[];
}

export interface TextosPageResponse {
  contenido: Texto[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}
