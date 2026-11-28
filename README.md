# Sistema Bibliotecario

Sistema de gestión de biblioteca compuesto por tres aplicaciones: una web (Angular),
una API REST (Spring Boot + PostgreSQL) y una aplicación móvil (Ionic + Capacitor).

## Contenido del repositorio

| Carpeta | Descripción | Tecnologías |
| --- | --- | --- |
| [`frontend/`](frontend) | Aplicación web de gestión | Angular 20, Bootstrap 5, TypeScript |
| [`backend/`](backend) | API REST y lógica de negocio | Java, Spring Boot, Spring Security + JWT, JPA/Hibernate, PostgreSQL |
| [`movil/`](movil) | Aplicación móvil para estudiantes | Ionic, Angular, Capacitor (Android) |

## Funcionalidades

- Autenticación con JWT y control de acceso por roles (`ROLE_ADMIN`, `ROLE_BIBLIOTECARIO`).
- Gestión de áreas, editoriales, tipos, autores y textos.
- Catálogo de ejemplares y búsqueda de ejemplares digitales.
- Préstamos, devoluciones y anulación de devoluciones.
- Administración de usuarios, roles, menús y asignación de procesos.
- App móvil con login y consulta de préstamos del estudiante.

## Requisitos

- Node.js 20+ y npm
- Java 21+
- PostgreSQL 15+
- (Opcional, para la app móvil) Android Studio y el SDK de Android

## Cómo ejecutar

### 1. Base de datos

Crear la base de datos en PostgreSQL:

```sql
CREATE DATABASE biblioteca;
```

El backend usa `spring.jpa.hibernate.ddl-auto=update`, por lo que las tablas se crean
automáticamente al iniciar.

### 2. Backend (API REST)

```bash
cd backend
cp src/main/resources/application.properties.example src/main/resources/application.properties
# Editar application.properties con tus credenciales de PostgreSQL y tu clave JWT
./mvnw spring-boot:run
```

En Windows: `mvnw.cmd spring-boot:run`

La API queda disponible en `http://localhost:8080`.

> `application.properties` no se incluye en el repositorio porque contiene credenciales
> locales. Usa el archivo `.example` como plantilla.

### 3. Frontend web

```bash
cd frontend
npm install
npm start
```

La aplicación queda disponible en `http://localhost:4200`. La URL de la API se configura
en `src/environments/environment.ts`.

### 4. Aplicación móvil

```bash
cd movil
npm install
ionic serve
```

Para compilar en Android:

```bash
npx cap sync android
npx cap open android
```

La URL de la API se configura en `movil/src/environments/environment.ts`
(por defecto apunta a la IP local de la red donde corre el backend).

## Estructura

```
sistema-biliotecario/
├── frontend/   # Angular: layouts, guards, servicios, features por módulo
├── backend/    # Spring Boot: controllers, services, repositories, models, security
└── movil/      # Ionic: login, home, préstamos + proyecto Android (Capacitor)
```

## Autor

[GermiYam](https://github.com/GermiYam)
