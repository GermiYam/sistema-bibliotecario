export interface Rol {
  codr: number;
  nombre: string;
  estado: number;
}

export interface RolesPageResponse {
  contenido: Rol[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface RolRequest {
  nombre: string;
}
