export interface Autor {
  coda: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
  estado: number;
}

export interface AutorDetalle {
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string | null;
}

export interface AutoresPageResponse {
  contenido: Autor[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface AutorRequest {
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
}
