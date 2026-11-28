export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  username: string;
  user: string;
  cedula: string;
  token: string;
  fecha: string;
}

export interface SesionMovil {
  username: string;
  nombre: string;
  cedula: string;
  token: string;
}
