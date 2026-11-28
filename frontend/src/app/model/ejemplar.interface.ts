export interface Ejemplar {
  codinv: number;
  disponible: number;
  estado: number;
}

export interface EjemplaresPageResponse {
  contenido: Ejemplar[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}
