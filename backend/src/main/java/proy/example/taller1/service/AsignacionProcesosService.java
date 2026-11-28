package proy.example.taller1.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.dto.MenuAsignacionProcesoDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.ProcesoAsignacionMenuDTO;
import proy.example.taller1.repository.AsignacionProcesosRepo;

@Service
@RequiredArgsConstructor
public class AsignacionProcesosService {

    private static final int TAMANO_MAXIMO = 10;

    private final AsignacionProcesosRepo asignacionProcesosRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<MenuAsignacionProcesoDTO> listarMenus(
            String nombre,
            int pagina,
            int tamano) {

        String nombreValidado = normalizarTexto(nombre);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);
        long total = asignacionProcesosRepo.contarMenus(nombreValidado);
        List<MenuAsignacionProcesoDTO> contenido =
                asignacionProcesosRepo.buscarMenus(
                        nombreValidado,
                        tamanoValidado,
                        (long) paginaValidada * tamanoValidado
                );

        return PageResponseDTO.<MenuAsignacionProcesoDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<ProcesoAsignacionMenuDTO> listarProcesos(
            int codm,
            String nombre,
            String asignacion,
            int pagina,
            int tamano) {

        validarMenu(codm);
        String nombreValidado = normalizarTexto(nombre);
        String asignacionValidada = normalizarAsignacion(asignacion);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);
        long total = asignacionProcesosRepo.contarProcesos(
                codm,
                nombreValidado,
                asignacionValidada
        );
        List<ProcesoAsignacionMenuDTO> contenido =
                asignacionProcesosRepo.buscarProcesos(
                        codm,
                        nombreValidado,
                        asignacionValidada,
                        tamanoValidado,
                        (long) paginaValidada * tamanoValidado
                );

        return PageResponseDTO.<ProcesoAsignacionMenuDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional
    public void asignar(int codm, int codp) {
        if (codp <= 0) {
            throw new IllegalArgumentException(
                    "El código del proceso debe ser mayor que cero"
            );
        }
        validarMenu(codm);
        if (!asignacionProcesosRepo.existeProceso(codp)) {
            throw new RecursoNoEncontradoException(
                    "El proceso no existe"
            );
        }
        asignacionProcesosRepo.asignar(codm, codp);
    }

    @Transactional
    public void quitar(int codm, int codp) {
        validarMenu(codm);
        if (codp <= 0) {
            throw new IllegalArgumentException(
                    "El código del proceso debe ser mayor que cero"
            );
        }
        asignacionProcesosRepo.quitar(codm, codp);
    }

    private void validarMenu(int codm) {
        if (codm <= 0 || !asignacionProcesosRepo.existeMenu(codm)) {
            throw new RecursoNoEncontradoException(
                    "El menú no existe"
            );
        }
    }

    private String normalizarTexto(String nombre) {
        return nombre == null || nombre.isBlank() ? null : nombre.trim();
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
