package proy.example.taller1.model.dto;

import java.time.LocalDate;

public record PrestamoResumenDTO(
        int codp,
        LocalDate fecha,
        String estudiante,
        LocalDate fini,
        LocalDate ffin,
        int tipoPres,
        int estado,
        boolean tienePendiente) {
}
