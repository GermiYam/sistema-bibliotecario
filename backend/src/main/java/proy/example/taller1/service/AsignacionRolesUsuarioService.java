package proy.example.taller1.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.RolAsignacionUsuarioDTO;
import proy.example.taller1.model.dto.UsuarioAsignacionRolDTO;
import proy.example.taller1.repository.AsignacionRolesUsuarioRepo;

@Service
@RequiredArgsConstructor
public class AsignacionRolesUsuarioService {

    private static final int TAMANO_MAXIMO = 10;
    private final AsignacionRolesUsuarioRepo repo;

    @Transactional(readOnly = true)
    public PageResponseDTO<UsuarioAsignacionRolDTO> listarUsuarios(
            String login,
            int pagina,
            int tamano) {

        String loginValidado = normalizarTexto(login);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);
        long total = repo.contarUsuarios(loginValidado);
        List<UsuarioAsignacionRolDTO> contenido = repo.buscarUsuarios(
                loginValidado,
                tamanoValidado,
                (long) paginaValidada * tamanoValidado
        );
        return PageResponseDTO.<UsuarioAsignacionRolDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<RolAsignacionUsuarioDTO> listarRoles(
            String login,
            String nombre,
            String asignacion,
            int pagina,
            int tamano) {

        validarUsuario(login);
        String nombreValidado = normalizarTexto(nombre);
        String asignacionValidada = normalizarAsignacion(asignacion);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);
        long total = repo.contarRoles(login, nombreValidado, asignacionValidada);
        List<RolAsignacionUsuarioDTO> contenido = repo.buscarRoles(
                login,
                nombreValidado,
                asignacionValidada,
                tamanoValidado,
                (long) paginaValidada * tamanoValidado
        );
        return PageResponseDTO.<RolAsignacionUsuarioDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional
    public void asignar(String login, int codr) {
        validarUsuario(login);
        if (codr <= 0 || !repo.existeRol(codr)) {
            throw new RecursoNoEncontradoException("El rol no existe");
        }
        repo.asignar(login, codr);
    }

    @Transactional
    public void quitar(String login, int codr) {
        validarUsuario(login);
        if (codr <= 0) {
            throw new IllegalArgumentException(
                    "El código del rol debe ser mayor que cero"
            );
        }
        repo.quitar(login, codr);
    }

    private void validarUsuario(String login) {
        if (login == null || login.isBlank()
                || !repo.existeUsuario(login.trim())) {
            throw new RecursoNoEncontradoException("El usuario no existe");
        }
    }

    private String normalizarTexto(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private String normalizarAsignacion(String asignacion) {
        String normalizada = asignacion == null || asignacion.isBlank()
                ? "TODOS"
                : asignacion.trim().toUpperCase();
        if (normalizada.equals("TODOS")
                || normalizada.equals("ASIGNADOS")
                || normalizada.equals("NO_ASIGNADOS")) {
            return normalizada;
        }
        throw new IllegalArgumentException(
                "El filtro debe ser TODOS, ASIGNADOS o NO_ASIGNADOS"
        );
    }

    private int validarTamano(int tamano) {
        return tamano <= 0 || tamano > TAMANO_MAXIMO ? TAMANO_MAXIMO : tamano;
    }

    private int calcularPaginas(long total, int tamano) {
        return (int) ((total + tamano - 1) / tamano);
    }
}
