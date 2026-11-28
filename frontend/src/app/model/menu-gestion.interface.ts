export interface MenuGestion {
  codm: number;
  nombre: string;
  estado: number;
}

export interface MenusPageResponse {
  contenido: MenuGestion[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface MenuRequest {
  nombre: string;
}
