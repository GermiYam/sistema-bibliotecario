import { Component, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import {
  IonButton,
  IonCard,
  IonCardContent,
  IonInput,
  IonItem,
  IonLabel,
  IonSpinner
} from '@ionic/angular';
import { AuthService } from '../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    IonButton,
    IonCard,
    IonCardContent,
    IonInput,
    IonItem,
    IonLabel,
    IonSpinner
  ],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss'
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly cargando = signal(false);
  readonly mensajeError = signal('');
  readonly loginForm = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  });

  constructor() {
    if (this.auth.estaAutenticado()) void this.router.navigateByUrl('/prestamos');
  }

  iniciarSesion(): void {
    this.mensajeError.set('');
    if (this.loginForm.invalid || this.cargando()) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.cargando.set(true);
    this.auth.iniciarSesion(this.loginForm.getRawValue()).subscribe({
      next: respuesta => {
        this.auth.guardarSesion(respuesta);
        this.cargando.set(false);
        void this.router.navigateByUrl('/prestamos');
      },
      error: (error: HttpErrorResponse) => {
        this.cargando.set(false);
        this.mensajeError.set(error.status === 0
          ? 'No se pudo conectar con la biblioteca. Revisa la conexión e inténtalo de nuevo.'
          : 'Usuario o contraseña incorrectos, o la cuenta no está habilitada.');
      }
    });
  }
}
