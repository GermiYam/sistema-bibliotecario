export interface Area {
  coda: number;
  nombre: string;
  estado: number;
}

export interface AreasPageResponse {
  contenido: Area[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface AreaRequest {
  nombre: string;
}
