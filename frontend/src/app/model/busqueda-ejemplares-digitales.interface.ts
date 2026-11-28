export interface DocumentoDigitalBusqueda {
  codtipo: number;
  tipo: string;
  archivoDisponible: boolean;
}

export interface EjemplarBusqueda {
  codt: number;
  titulo: string;
  autores: string;
  editorial: string;
  fechaPublicacion: string | null;
  area: string;
  tipos: string;
  ejemplaresFisicos: number;
  ejemplaresFisicosDisponibles: number;
  documentosDigitales: DocumentoDigitalBusqueda[];
}

export interface BusquedaEjemplaresDigitalesPage {
  contenido: EjemplarBusqueda[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface FiltrosBusquedaDigital {
  titulo: string;
  autor: string;
  coda: number | null;
  code: number | null;
  codtipo: number | null;
  page: number;
  size: number;
}
