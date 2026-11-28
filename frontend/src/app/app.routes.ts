import { Routes } from '@angular/router';
import { Layout } from './layout/layout';
import { GestionAreas } from './features/gestion-areas/gestion-areas';
import { GestionAutores } from './features/gestion-autores/gestion-autores';
import { AnulacionDevoluciones } from './features/anulacion-devoluciones/anulacion-devoluciones';
import { AsignarProcesos } from './features/asignar-procesos/asignar-procesos';
import { AsignarMenus } from './features/asignar-menus/asignar-menus';
import { AsignarRoles } from './features/asignar-roles/asignar-roles';
import { BusquedaEjemplaresDigitales } from './features/busqueda-ejemplares-digitales/busqueda-ejemplares-digitales';
import { GestionEditoriales } from './features/gestion-editoriales/gestion-editoriales';
import { GestionEjemplares } from './features/gestion-ejemplares/gestion-ejemplares';
import { GestionDevoluciones } from './features/gestion-devoluciones/gestion-devoluciones';
import { GestionMenus } from './features/gestion-menus/gestion-menus';
import { GestionPrestamos } from './features/gestion-prestamos/gestion-prestamos';
import { GestionRoles } from './features/gestion-roles/gestion-roles';
import { GestionTextos } from './features/gestion-textos/gestion-textos';
import { GestionTipos } from './features/gestion-tipos/gestion-tipos';
import { GestionUsuarios } from './features/gestion-usuarios/gestion-usuarios';
import { adminGuard } from './guards/admin.guard';
import { roleGuard } from './guards/role.guard';
import { ProcesoPlaceholder } from './shared/components/proceso-placeholder/proceso-placeholder';

export const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      {
        path: 'areas',
        component: GestionAreas,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'editoriales',
        component: GestionEditoriales,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'tipos',
        component: GestionTipos,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'autores',
        component: GestionAutores,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'textos',
        component: GestionTextos,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'ejemplares',
        component: GestionEjemplares,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'prestamos',
        component: GestionPrestamos,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'devoluciones',
        component: GestionDevoluciones,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'anulacion-devoluciones',
        component: AnulacionDevoluciones,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'anulaciones',
        component: AnulacionDevoluciones,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'anular-devoluciones',
        component: AnulacionDevoluciones,
        canActivate: [roleGuard(['ROLE_ADMIN', 'ROLE_BIBLIOTECARIO'])]
      },
      {
        path: 'asignar-procesos',
        component: AsignarProcesos,
        canActivate: [roleGuard(['ROLE_ADMIN'])]
      },
      {
        path: 'asignar-menus',
        component: AsignarMenus,
        canActivate: [roleGuard(['ROLE_ADMIN'])]
      },
      {
        path: 'asignar-roles',
        component: AsignarRoles,
        canActivate: [roleGuard(['ROLE_ADMIN'])]
      },
      {
        path: 'busqueda',
        component: BusquedaEjemplaresDigitales
      },
      { path: 'usuarios', component: GestionUsuarios, canActivate: [adminGuard] },
      { path: 'roles', component: GestionRoles, canActivate: [adminGuard] },
      { path: 'menus', component: GestionMenus, canActivate: [adminGuard] },
      { path: '**', component: ProcesoPlaceholder }
    ]
  }
];
