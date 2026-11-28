export type FiltroAsignacionProceso = 'TODOS' | 'ASIGNADOS' | 'NO_ASIGNADOS';

export interface MenuAsignacionProceso {
  codm: number;
  nombre: string;
}

export interface ProcesoAsignacionMenu {
  codp: number;
  nombre: string;
  asignado: boolean;
}

export interface PaginaAsignacion<T> {
  contenido: T[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}
