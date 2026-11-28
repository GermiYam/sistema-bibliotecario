import { FiltroAsignacion, PaginaAsignacion } from './asignacion-menus.interface';

export type { FiltroAsignacion, PaginaAsignacion };

export interface UsuarioAsignacionRol {
  login: string;
  nombre: string | null;
}

export interface RolAsignacionUsuario {
  codr: number;
  nombre: string;
  asignado: boolean;
}
