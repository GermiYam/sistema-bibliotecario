# Biblioteca móvil

Aplicación Ionic Angular para que una persona inicie sesión y consulte sus préstamos y ejemplares asociados.

## Vista previa en el navegador

1. Inicia el backend Spring Boot en el puerto 8080.
2. Desde esta carpeta ejecuta:

   npm install
   npm run start

3. Abre http://localhost:8100.

La dirección del backend para desarrollo está en src/environments/environment.ts.

## API utilizada

- POST /auth/login: inicia sesión con login y contraseña.
- GET /api/prestamos/mios: lista todos los préstamos vinculados a la persona autenticada.
- GET /api/prestamos/mios/{codp}: carga el detalle de un préstamo propio.

El backend valida la propiedad del préstamo antes de devolver el detalle. Una cuenta puede iniciar sesión aunque no tenga roles asignados.

## Preparación para Android

Antes de empaquetar la app para un teléfono, configura src/environments/environment.prod.ts con una dirección del backend que el teléfono pueda alcanzar por la red. No uses localhost en el teléfono: allí apunta al propio dispositivo. Luego se agregará la plataforma Android de Capacitor y se generará el APK.
