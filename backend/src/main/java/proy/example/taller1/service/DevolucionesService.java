package proy.example.taller1.service;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.ConflictoEstadoException;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.dto.DevolucionCrearDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.PrestamoDetalleDTO;
import proy.example.taller1.model.dto.PrestamoResumenDTO;
import proy.example.taller1.repository.DevolucionesRepo;

@Service
@RequiredArgsConstructor
public class DevolucionesService {

    private static final int TAMANO_MAXIMO_PRESTAMOS = 15;
    private static final int TAMANO_MAXIMO_DETALLE = 10;
    private static final ZoneId ZONA_BOLIVIA = ZoneId.of("America/La_Paz");

    private final DevolucionesRepo devolucionesRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<PrestamoResumenDTO> listar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer codp,
            String clasificacion,
            int pagina,
            int tamano) {

        validarRangoFechas(fechaInicio, fechaFin);
        if (codp != null && codp <= 0) {
            throw new IllegalArgumentException(
                    "El número de préstamo debe ser mayor que cero"
            );
        }

        String clasificacionValidada = normalizarClasificacion(clasificacion);
        String estudianteValidado = estudiante == null || estudiante.isBlank()
                ? null
                : estudiante.trim();
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano, TAMANO_MAXIMO_PRESTAMOS);

        long total = devolucionesRepo.contar(
                fechaInicio,
                fechaFin,
                estudianteValidado,
                codp,
                clasificacionValidada
        );
        List<PrestamoResumenDTO> contenido = devolucionesRepo.buscar(
                fechaInicio,
                fechaFin,
                estudianteValidado,
                codp,
                clasificacionValidada,
                tamanoValidado,
                (long) paginaValidada * tamanoValidado
        );

        return PageResponseDTO.<PrestamoResumenDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<PrestamoDetalleDTO> detalle(
            int codp,
            int pagina,
            int tamano) {

        if (codp <= 0) {
            throw new IllegalArgumentException(
                    "El número de préstamo debe ser mayor que cero"
            );
        }
        if (devolucionesRepo.obtenerEstadoPrestamo(codp).isEmpty()) {
            throw new RecursoNoEncontradoException("El préstamo no existe");
        }

        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano, TAMANO_MAXIMO_DETALLE);
        long total = devolucionesRepo.contarDetalle(codp);

        return PageResponseDTO.<PrestamoDetalleDTO>builder()
                .contenido(devolucionesRepo.buscarDetalle(
                        codp,
                        tamanoValidado,
                        (long) paginaValidada * tamanoValidado
                ))
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional
    public int guardar(DevolucionCrearDTO dto, String login) {
        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos de la devolución son obligatorios"
            );
        }
        if (login == null || login.isBlank()) {
            throw new IllegalArgumentException(
                    "No se pudo identificar al usuario que registra la devolución"
            );
        }
        if (dto.codp() <= 0) {
            throw new IllegalArgumentException(
                    "El número de préstamo debe ser mayor que cero"
            );
        }
        if (dto.codigosInventario() == null
                || dto.codigosInventario().isEmpty()) {
            throw new IllegalArgumentException(
                    "Debe seleccionar al menos un ejemplar pendiente"
            );
        }

        Set<Integer> codigosUnicos = new HashSet<>(dto.codigosInventario());
        if (codigosUnicos.size() != dto.codigosInventario().size()) {
            throw new IllegalArgumentException(
                    "No se puede devolver el mismo ejemplar más de una vez"
            );
        }
        for (Integer codinv : dto.codigosInventario()) {
            if (codinv == null || codinv <= 0) {
                throw new IllegalArgumentException(
                        "Todos los códigos de inventario deben ser válidos"
                );
            }
        }

        int estadoPrestamo = devolucionesRepo
                .bloquearYObtenerEstadoPrestamo(dto.codp())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El préstamo no existe"
                ));
        if (estadoPrestamo != 1) {
            throw new ConflictoEstadoException(
                    "No se puede registrar la devolución de un préstamo dado de baja"
            );
        }

        int codd = devolucionesRepo.crearCabecera(
                LocalDate.now(ZONA_BOLIVIA),
                login,
                dto.codp()
        );

        for (Integer codinv : dto.codigosInventario()) {
            if (devolucionesRepo.marcarEjemplarDevuelto(dto.codp(), codinv) != 1) {
                throw new ConflictoEstadoException(
                        "El ejemplar " + codinv
                                + " ya fue devuelto o no pertenece a este préstamo"
                );
            }
            if (devolucionesRepo.liberarEjemplar(codinv) != 1) {
                throw new ConflictoEstadoException(
                        "No se pudo liberar el ejemplar " + codinv
                                + "; revisa su estado actual"
                );
            }
            devolucionesRepo.agregarDetalleDevolucion(codd, codinv);
        }

        return codd;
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

    private String normalizarClasificacion(String clasificacion) {
        String normalizada = clasificacion == null || clasificacion.isBlank()
                ? "PRESTADOS"
                : clasificacion.trim().toUpperCase();

        if (normalizada.equals("PRESTADOS") || normalizada.equals("DEVUELTOS")) {
            return normalizada;
        }
        throw new IllegalArgumentException(
                "La clasificación debe ser PRESTADOS o DEVUELTOS"
        );
    }
}
