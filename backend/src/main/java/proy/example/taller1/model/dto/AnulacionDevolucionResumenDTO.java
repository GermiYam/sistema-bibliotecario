package proy.example.taller1.model.dto;

import java.time.LocalDate;

public record AnulacionDevolucionResumenDTO(
        int codd,
        LocalDate fecha,
        String estudiante,
        int codp,
        int estado,
        boolean tienePrestamoPosterior) {
}
