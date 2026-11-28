package proy.example.taller1.service;

import java.time.LocalDate;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.ConflictoEstadoException;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.dto.AnulacionDevolucionDetalleDTO;
import proy.example.taller1.model.dto.AnulacionDevolucionResumenDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.AnulacionDevolucionesRepo;
import proy.example.taller1.repository.AnulacionDevolucionesRepo.CabeceraDevolucion;

@Service
@RequiredArgsConstructor
public class AnulacionDevolucionesService {

    private static final int TAMANO_MAXIMO_DEVOLUCIONES = 15;
    private static final int TAMANO_MAXIMO_DETALLE = 10;

    private final AnulacionDevolucionesRepo anulacionDevolucionesRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<AnulacionDevolucionResumenDTO> listar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            String estado,
            int pagina,
            int tamano) {

        validarRangoFechas(fechaInicio, fechaFin);
        Integer estadoValidado = normalizarEstado(estado);
        String estudianteValidado = estudiante == null || estudiante.isBlank()
                ? null
                : estudiante.trim();
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano, TAMANO_MAXIMO_DEVOLUCIONES);

        long total = anulacionDevolucionesRepo.contar(
                fechaInicio,
                fechaFin,
                estudianteValidado,
                estadoValidado
        );
        List<AnulacionDevolucionResumenDTO> contenido =
                anulacionDevolucionesRepo.buscar(
                        fechaInicio,
                        fechaFin,
                        estudianteValidado,
                        estadoValidado,
                        tamanoValidado,
                        (long) paginaValidada * tamanoValidado
                );

        return PageResponseDTO.<AnulacionDevolucionResumenDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<AnulacionDevolucionDetalleDTO> detalle(
            int codd,
            int pagina,
            int tamano) {

        if (codd <= 0) {
            throw new IllegalArgumentException(
                    "El código de devolución debe ser mayor que cero"
            );
        }
        if (anulacionDevolucionesRepo.buscarCabecera(codd).isEmpty()) {
            throw new RecursoNoEncontradoException(
                    "La devolución no existe"
            );
        }

        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano, TAMANO_MAXIMO_DETALLE);
        long total = anulacionDevolucionesRepo.contarDetalle(codd);

        return PageResponseDTO.<AnulacionDevolucionDetalleDTO>builder()
                .contenido(anulacionDevolucionesRepo.buscarDetalle(
                        codd,
                        tamanoValidado,
                        (long) paginaValidada * tamanoValidado
                ))
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional
    public void anular(int codd) {
        if (codd <= 0) {
            throw new IllegalArgumentException(
                    "El código de devolución debe ser mayor que cero"
            );
        }

        CabeceraDevolucion cabecera = anulacionDevolucionesRepo
                .bloquearCabecera(codd)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "La devolución no existe"
                ));
        if (cabecera.estado() != 1) {
            throw new ConflictoEstadoException(
                    "La devolución ya fue anulada"
            );
        }

        List<Integer> codigos = anulacionDevolucionesRepo
                .listarCodigosEjemplares(codd);
        if (codigos.isEmpty()) {
            throw new ConflictoEstadoException(
                    "No se puede anular una devolución sin ejemplares asociados"
            );
        }

        for (Integer codinv : codigos) {
            if (!anulacionDevolucionesRepo.bloquearEjemplarLibre(codinv)) {
                throw new ConflictoEstadoException(
                        "No se puede anular la devolución porque el ejemplar "
                                + codinv
                                + " no está libre y activo"
                );
            }
        }

        anulacionDevolucionesRepo
                .buscarEjemplarConPrestamoPosterior(codd, cabecera.codp())
                .ifPresent(codinv -> {
                    throw new ConflictoEstadoException(
                            "No se puede anular la devolución porque el ejemplar "
                                    + codinv
                                    + " fue usado en un préstamo posterior"
                    );
                });

        for (Integer codinv : codigos) {
            if (anulacionDevolucionesRepo.ocuparEjemplar(codinv) != 1) {
                throw new ConflictoEstadoException(
                        "No se pudo ocupar el ejemplar " + codinv
                                + "; revisa su estado actual"
                );
            }
            if (anulacionDevolucionesRepo
                    .marcarEjemplarPendiente(cabecera.codp(), codinv) != 1) {
                throw new ConflictoEstadoException(
                        "El ejemplar " + codinv
                                + " no figura como devuelto en el préstamo"
                );
            }
        }

        if (cabecera.estadoPrestamo() == 0
                && anulacionDevolucionesRepo.reactivarPrestamo(cabecera.codp()) != 1) {
            throw new ConflictoEstadoException(
                    "No se pudo reactivar el préstamo asociado"
            );
        }

        if (anulacionDevolucionesRepo.anularDevolucion(codd) != 1) {
            throw new ConflictoEstadoException(
                    "No se pudo anular la devolución; vuelve a intentarlo"
            );
        }
    }

    private void validarRangoFechas(LocalDate fechaInicio, LocalDate fechaFin) {
        if (fechaInicio != null
                && fechaFin != null
                && fechaInicio.isAfter(fechaFin)) {
            throw new IllegalArgumentException(
                    "La fecha inicial no puede ser posterior a la fecha final"
            );
        }
    }

    private int validarTamano(int tamano, int maximo) {
        return tamano <= 0 || tamano > maximo ? maximo : tamano;
    }

    private int calcularPaginas(long total, int tamano) {
        return (int) ((total + tamano - 1) / tamano);
    }

    private Integer normalizarEstado(String estado) {
        String normalizado = estado == null
                ? "ACTIVOS"
                : estado.trim().toUpperCase();
        if (normalizado.equals("TODOS")) return null;
        if (normalizado.equals("ACTIVOS") || normalizado.equals("1")) return 1;
        if (normalizado.equals("BAJAS") || normalizado.equals("0")) return 0;
        throw new IllegalArgumentException(
                "El estado debe ser ACTIVOS, BAJAS o TODOS"
        );
    }
}
