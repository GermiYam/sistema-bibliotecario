export interface PrestamoResumen {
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
