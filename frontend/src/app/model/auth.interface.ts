export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  fecha: string;
  cedula: string;
  user: string;
  token: string;
  username: string;
  mensaje?: string;
}

export interface AuthMeResponse {
  fecha: string;
  cedula: string;
  user: string;
  username: string;
}

export interface AuthSession extends AuthMeResponse {
  token: string;
  roles: string[];
  rolSeleccionado: string;
}
