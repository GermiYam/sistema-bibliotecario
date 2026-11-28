export interface PersonaGestion {
  codper: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  estado: number;
  foto: string | null;
  tieneUsuario: number;
}

export interface PersonasPageResponse {
  contenido: PersonaGestion[];
  totalElementos: number;
  totalPaginas: number;
  paginaActual: number;
}

export interface PersonaDetalle {
  codper: number;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  tipoper: string;
  estado: number;
  foto: string | null;
  cedula: number | null;
  telefonos: string[];
  login: string | null;
}

export interface PersonaCrear {
  cedula: number | null;
  nombre: string;
  ap: string | null;
  am: string | null;
  genero: string;
  tipoper: string;
  telefonos: string[];
}
