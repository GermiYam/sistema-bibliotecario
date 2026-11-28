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
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.EjemplarPrestamoOpcionDTO;
import proy.example.taller1.model.dto.EstudiantePrestamoOpcionDTO;
import proy.example.taller1.model.dto.PrestamoCrearDTO;
import proy.example.taller1.model.dto.PrestamoComprobanteDTO;
import proy.example.taller1.model.dto.PrestamoDetalleDTO;
import proy.example.taller1.model.dto.PrestamoResumenDTO;
import proy.example.taller1.repository.PrestamosRepo;

@Service
@RequiredArgsConstructor
public class PrestamosService {

    private static final int TAMANO_MAXIMO_PRESTAMOS = 15;
    private static final int TAMANO_MAXIMO_DETALLE = 10;
    private static final ZoneId ZONA_BOLIVIA = ZoneId.of("America/La_Paz");

    private final PrestamosRepo prestamosRepo;

    @Transactional(readOnly = true)
    public List<EstudiantePrestamoOpcionDTO> listarEstudiantesElegibles() {
        return prestamosRepo.listarEstudiantesElegibles();
    }

    @Transactional(readOnly = true)
    public List<EjemplarPrestamoOpcionDTO> listarEjemplaresDisponibles() {
        return prestamosRepo.listarEjemplaresDisponibles();
    }

    @Transactional
    public int crear(PrestamoCrearDTO dto, String login) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos del préstamo son obligatorios"
            );
        }
        if (login == null || login.isBlank()) {
            throw new IllegalArgumentException(
                    "No se pudo identificar al usuario que registra el préstamo"
            );
        }
        if (dto.fini().isAfter(dto.ffin())) {
            throw new IllegalArgumentException(
                    "La fecha de inicio no puede ser posterior a la fecha fin"
            );
        }
        if (dto.tipoPres() != 1 && dto.tipoPres() != 2) {
            throw new IllegalArgumentException(
                    "El tipo de préstamo debe ser En Sala o Domicilio"
            );
        }
        if (dto.codigosInventario() == null
                || dto.codigosInventario().isEmpty()) {
            throw new IllegalArgumentException(
                    "Debe seleccionar al menos un ejemplar"
            );
        }

        if (!prestamosRepo.existeEstudianteElegible(dto.ci())) {
            throw new RecursoNoEncontradoException(
                    "El estudiante debe estar activo y tener una cédula registrada"
            );
        }

        Set<Integer> codigosUnicos = new HashSet<>(dto.codigosInventario());
        if (codigosUnicos.size() != dto.codigosInventario().size()) {
            throw new IllegalArgumentException(
                    "No se puede seleccionar el mismo ejemplar más de una vez"
            );
        }

        for (Integer codinv : dto.codigosInventario()) {
            if (codinv == null || codinv <= 0) {
                throw new IllegalArgumentException(
                        "Todos los ejemplares seleccionados deben ser válidos"
                );
            }
            if (prestamosRepo.ocuparEjemplarSiDisponible(codinv) != 1) {
                throw new ConflictoEstadoException(
                        "El ejemplar " + codinv
                                + " ya no está libre, está dado de baja "
                                + "o pertenece a un texto inactivo"
                );
            }
        }

        int codp = prestamosRepo.crearCabecera(
                LocalDate.now(ZONA_BOLIVIA),
                dto.fini(),
                dto.ffin(),
                dto.tipoPres(),
                dto.ci(),
                login
        );

        for (Integer codinv : dto.codigosInventario()) {
            prestamosRepo.agregarDetalle(codp, codinv);
        }

        return codp;
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<PrestamoResumenDTO> listar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            String estado,
            int pagina,
            int tamano) {

        validarRangoFechas(fechaInicio, fechaFin);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano, TAMANO_MAXIMO_PRESTAMOS);
        Integer estadoNormalizado = normalizarEstado(estado);
        String estudianteNormalizado = normalizarEstudiante(estudiante);

        long total = prestamosRepo.contar(
                fechaInicio,
                fechaFin,
                estudianteNormalizado,
                estadoNormalizado
        );
        List<PrestamoResumenDTO> contenido = prestamosRepo.buscar(
                fechaInicio,
                fechaFin,
                estudianteNormalizado,
                estadoNormalizado,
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
    public List<PrestamoResumenDTO> listarPrestamosDelUsuario(String login) {
        validarLoginAutenticado(login);
        return prestamosRepo.buscarPrestamosDelUsuario(login);
    }

    @Transactional(readOnly = true)
    public List<PrestamoDetalleDTO> detalleDelUsuario(int codp, String login) {
        validarLoginAutenticado(login);
        if (!prestamosRepo.perteneceAlUsuario(codp, login)) {
            throw new RecursoNoEncontradoException("El préstamo no existe");
        }
        return prestamosRepo.buscarDetalleDelUsuario(codp, login);
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<PrestamoDetalleDTO> detalle(
            int codp,
            int pagina,
            int tamano) {

        validarPrestamo(codp);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano, TAMANO_MAXIMO_DETALLE);
        long total = prestamosRepo.contarDetalle(codp);

        return PageResponseDTO.<PrestamoDetalleDTO>builder()
                .contenido(prestamosRepo.buscarDetalle(
                        codp,
                        tamanoValidado,
                        (long) paginaValidada * tamanoValidado
                ))
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public PrestamoComprobanteDTO comprobante(int codp) {
        return prestamosRepo.buscarComprobante(codp)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El préstamo no existe"
                ));
    }

    @Transactional
    public void darDeBaja(int codp) {

        if (prestamosRepo.darDeBajaSiNoTienePendientes(codp) == 1) {
            return;
        }

        validarPrestamo(codp);
        if (prestamosRepo.estaDadoDeBaja(codp)) {
            throw new ConflictoEstadoException(
                    "El préstamo ya está dado de baja"
            );
        }
        if (prestamosRepo.tienePendientes(codp)) {
            throw new ConflictoEstadoException(
                    "No se puede dar de baja el préstamo mientras tenga ejemplares pendientes de devolución"
            );
        }

        throw new ConflictoEstadoException(
                "No se pudo dar de baja el préstamo; vuelve a intentarlo"
        );
    }

    private void validarPrestamo(int codp) {
        if (!prestamosRepo.existe(codp)) {
            throw new RecursoNoEncontradoException("El préstamo no existe");
        }
    }

    private void validarLoginAutenticado(String login) {
        if (login == null || login.isBlank()) {
            throw new RecursoNoEncontradoException(
                    "No se pudo identificar al usuario autenticado"
            );
        }
    }

    private void validarRangoFechas(
            LocalDate fechaInicio,
            LocalDate fechaFin) {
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

    private String normalizarEstudiante(String estudiante) {
        return estudiante == null || estudiante.isBlank()
                ? null
                : estudiante.trim();
    }

    private Integer normalizarEstado(String estado) {
        String normalizado = estado == null
                ? "1"
                : estado.trim().toUpperCase();

        if (normalizado.equals("TODOS")) {
            return null;
        }
        if (normalizado.equals("1")) {
            return 1;
        }
        if (normalizado.equals("0")) {
            return 0;
        }

        throw new IllegalArgumentException(
                "El estado debe ser 1 (activo), 0 (baja) o TODOS"
        );
    }
}
