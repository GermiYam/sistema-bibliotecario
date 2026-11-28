package proy.example.taller1.model.dto;

import java.util.List;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record DevolucionCrearDTO(
        @Positive int codp,
        @NotEmpty List<@NotNull @Positive Integer> codigosInventario) {
}
