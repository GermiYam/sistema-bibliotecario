export type ClasificacionDevolucion = 'PRESTADOS' | 'DEVUELTOS';

export interface PrestamoDevolucion {
  codp: number;
  fecha: string;
  estudiante: string;
  fini: string;
  ffin: string;
  tipoPres: number;
  estado: number;
  tienePendiente: boolean;
}

export interface EjemplarDevolucion {
  codinv: number;
  tituloEjemplar: string;
  estado: number;
}

export interface PaginaDevoluciones<T> {
  contenido: T[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface GuardarDevolucionRequest {
  codp: number;
  codigosInventario: number[];
}

export interface DevolucionCreada {
  codd: number;
}
