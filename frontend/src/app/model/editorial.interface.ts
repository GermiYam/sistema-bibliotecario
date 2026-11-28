export interface Editorial {
  code: number;
  nombre: string;
  estado: number;
}

export interface EditorialesPageResponse {
  contenido: Editorial[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface EditorialRequest {
  nombre: string;
}
