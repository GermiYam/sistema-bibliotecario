export interface ProcesoMenu {
  codp: number;
  nombre: string;
  enlace: string;
  estado: number;
}

export interface Menu {
  codm: number;
  nombre: string;
  procesos: ProcesoMenu[];
}
