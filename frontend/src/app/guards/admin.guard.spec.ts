import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { adminGuard } from './admin.guard';

describe('adminGuard', () => {
  let authService: AuthService;
  let router: Router;

  const ejecutarGuard = () =>
    TestBed.runInInjectionContext(() => adminGuard(null as never, null as never));

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideRouter([]), AuthService]
    });

    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    sessionStorage.clear();
  });

  it('bloquea sin sesión y redirige al inicio', () => {
    const resultado = ejecutarGuard();

    expect(resultado.toString()).toBe('/');
  });

  it('bloquea con sesión pero sin rol admin y redirige al inicio', () => {
    authService.estaConectado.set(true);
    authService.rolSeleccionado.set('ROLE_USER');

    const resultado = ejecutarGuard();

    expect(resultado.toString()).toBe('/');
  });

  it('permite con sesión y rol admin', () => {
    authService.estaConectado.set(true);
    authService.rolSeleccionado.set('ROLE_ADMIN');

    expect(ejecutarGuard()).toBe(true);
  });

  it('usa el router para construir la redirección', () => {
    spyOn(router, 'parseUrl').and.callThrough();

    ejecutarGuard();

    expect(router.parseUrl).toHaveBeenCalledWith('/');
  });
});
