package proy.example.taller1.model.dto;

import java.time.LocalDate;
import java.util.List;

public record EjemplarBusquedaDTO(
        int codt,
        String titulo,
        String autores,
        String editorial,
        LocalDate fechaPublicacion,
        String area,
        String tipos,
        int ejemplaresFisicos,
        int ejemplaresFisicosDisponibles,
        List<DocumentoDigitalBusquedaDTO> documentosDigitales) {
}
