package proy.example.taller1.model.dto;

import java.time.LocalDate;

public record EjemplarBusquedaFilaDTO(
        int codt,
        String titulo,
        String autores,
        String editorial,
        LocalDate fechaPublicacion,
        String area,
        String tipos,
        int ejemplaresFisicos,
        int ejemplaresFisicosDisponibles) {
}
