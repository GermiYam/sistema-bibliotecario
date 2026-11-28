package proy.example.taller1.model.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record PrestamoCrearDTO(
        @NotNull LocalDate fini,
        @NotNull LocalDate ffin,
        @NotNull Integer tipoPres,
        @NotNull @Positive Integer ci,
        @NotEmpty List<@NotNull @Positive Integer> codigosInventario) {
}
