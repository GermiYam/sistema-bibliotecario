export type FiltroAsignacion = 'TODOS' | 'ASIGNADOS' | 'NO_ASIGNADOS';

export interface PaginaAsignacion<T> {
  contenido: T[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface RolAsignacionMenu {
  codr: number;
  nombre: string;
}

export interface MenuAsignacionRol {
  codm: number;
  nombre: string;
  asignado: boolean;
}
