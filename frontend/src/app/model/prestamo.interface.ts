export type FiltroEstadoPrestamo = '1' | '0' | 'TODOS';

export interface Prestamo {
  codp: number;
  fecha: string;
  estudiante: string;
  fini: string;
  ffin: string;
  tipoPres: number;
  estado: number;
  tienePendiente: boolean;
}

export interface PrestamoDetalle {
  codinv: number;
  tituloEjemplar: string;
  estado: number;
}

export interface PrestamoComprobante {
  codp: number;
  fecha: string;
  estudiante: string;
  fini: string;
  ffin: string;
  tipoPres: number;
  estado: number;
  ejemplares: PrestamoDetalle[];
}

export interface EstudiantePrestamo {
  ci: number;
  nombre: string;
  ap: string | null;
  am: string | null;
}

export interface EjemplarDisponiblePrestamo {
  codinv: number;
  titulo: string;
}

export interface PrestamoCrearRequest {
  fini: string;
  ffin: string;
  tipoPres: number;
  ci: number;
  codigosInventario: number[];
}

export interface PrestamoCreado {
  codp: number;
}

export interface PrestamosPageResponse {
  contenido: Prestamo[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface PrestamoDetallePageResponse {
  contenido: PrestamoDetalle[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}
