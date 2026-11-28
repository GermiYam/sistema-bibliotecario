package proy.example.taller1.model.dto;

import java.time.LocalDate;
import java.util.List;

public record PrestamoComprobanteDTO(
        int codp,
        LocalDate fecha,
        String estudiante,
        LocalDate fini,
        LocalDate ffin,
        int tipoPres,
        int estado,
        List<PrestamoDetalleDTO> ejemplares) {
}
