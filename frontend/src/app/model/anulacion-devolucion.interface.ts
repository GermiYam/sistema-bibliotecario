export type FiltroEstadoAnulacion = '1' | '0' | 'TODOS';

export interface DevolucionAnulacion {
  codd: number;
  fecha: string;
  estudiante: string;
  codp: number;
  estado: number;
  tienePrestamoPosterior: boolean;
}

export interface EjemplarDevolucionAnulacion {
  codinv: number;
  tituloEjemplar: string;
}

export interface PaginaAnulacion<T> {
  contenido: T[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}
