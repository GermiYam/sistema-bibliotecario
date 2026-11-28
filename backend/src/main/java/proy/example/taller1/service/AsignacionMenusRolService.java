package proy.example.taller1.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.dto.MenuAsignacionRolDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.RolAsignacionMenuDTO;
import proy.example.taller1.repository.AsignacionMenusRolRepo;

@Service
@RequiredArgsConstructor
public class AsignacionMenusRolService {

    private static final int TAMANO_MAXIMO = 10;
    private final AsignacionMenusRolRepo repo;

    @Transactional(readOnly = true)
    public PageResponseDTO<RolAsignacionMenuDTO> listarRoles(
            String nombre,
            int pagina,
            int tamano) {

        String nombreValidado = normalizarTexto(nombre);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);
        long total = repo.contarRoles(nombreValidado);
        List<RolAsignacionMenuDTO> contenido = repo.buscarRoles(
                nombreValidado,
                tamanoValidado,
                (long) paginaValidada * tamanoValidado
        );
        return PageResponseDTO.<RolAsignacionMenuDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<MenuAsignacionRolDTO> listarMenus(
            int codr,
            String nombre,
            String asignacion,
            int pagina,
            int tamano) {

        validarRol(codr);
        String nombreValidado = normalizarTexto(nombre);
        String asignacionValidada = normalizarAsignacion(asignacion);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);
        long total = repo.contarMenus(codr, nombreValidado, asignacionValidada);
        List<MenuAsignacionRolDTO> contenido = repo.buscarMenus(
                codr,
                nombreValidado,
                asignacionValidada,
                tamanoValidado,
                (long) paginaValidada * tamanoValidado
        );
        return PageResponseDTO.<MenuAsignacionRolDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional
    public void asignar(int codr, int codm) {
        validarRol(codr);
        if (codm <= 0 || !repo.existeMenu(codm)) {
            throw new RecursoNoEncontradoException("El menú no existe");
        }
        repo.asignar(codr, codm);
    }

    @Transactional
    public void quitar(int codr, int codm) {
        validarRol(codr);
        if (codm <= 0) {
            throw new IllegalArgumentException(
                    "El código del menú debe ser mayor que cero"
            );
        }
        repo.quitar(codr, codm);
    }

    private void validarRol(int codr) {
        if (codr <= 0 || !repo.existeRol(codr)) {
            throw new RecursoNoEncontradoException("El rol no existe");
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
