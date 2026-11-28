import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { roleGuard } from './role.guard';

const ROLES_AREAS = ['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'];

describe('roleGuard', () => {
  let authService: AuthService;
  let router: Router;

  const ejecutarGuard = (roles = ROLES_AREAS) =>
    TestBed.runInInjectionContext(() => roleGuard(roles)(null as never, null as never));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([]), AuthService]
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    sessionStorage.clear();
  });

  it('bloquea sin sesión y redirige al inicio', () => {
    expect(ejecutarGuard().toString()).toBe('/');
  });

  it('bloquea un rol no permitido', () => {
    authService.estaConectado.set(true);
    authService.rolSeleccionado.set('ROLE_USER');

    expect(ejecutarGuard().toString()).toBe('/');
  });

  it('permite el rol administrador', () => {
    authService.estaConectado.set(true);
    authService.rolSeleccionado.set('ROLE_ADMIN');

    expect(ejecutarGuard()).toBe(true);
  });

  it('permite el rol bibliotecario', () => {
    authService.estaConectado.set(true);
    authService.rolSeleccionado.set('ROLE_BIBLIOTECARIO');

    expect(ejecutarGuard()).toBe(true);
  });

  it('usa el router para construir la redirección', () => {
    spyOn(router, 'parseUrl').and.callThrough();

    ejecutarGuard();

    expect(router.parseUrl).toHaveBeenCalledWith('/');
  });
});
