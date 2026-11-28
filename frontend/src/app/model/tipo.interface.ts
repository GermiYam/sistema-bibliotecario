export interface Tipo {
  codtipo: number;
  nombre: string;
  estado: number;
  sw: number;
  documento?: string | null;
}

export interface TiposPageResponse {
  contenido: Tipo[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface TipoRequest {
  nombre: string;
  sw: number;
}
