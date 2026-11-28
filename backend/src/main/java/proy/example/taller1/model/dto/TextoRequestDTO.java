package proy.example.taller1.model.dto;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class TextoRequestDTO {

    @NotBlank(message = "El título es obligatorio")
    @Size(max = 150, message = "El título no puede superar los 150 caracteres")
    private String titulo;

    @Size(max = 1000, message = "El resumen no puede superar los 1000 caracteres")
    private String resumen;

    @Size(max = 20, message = "El ISBN no puede superar los 20 caracteres")
    private String isbn;

    @Min(value = 1, message = "La edición debe ser mayor o igual a 1")
    private Integer edicion;

    private LocalDate fechapub;

    @NotNull(message = "La editorial es obligatoria")
    private Integer code;

    @NotNull(message = "El área es obligatoria")
    private Integer coda;

    @NotEmpty(message = "Debe seleccionar al menos un tipo")
    private List<@NotNull(message = "El tipo no es válido") Integer> codtipos;

    @NotEmpty(message = "Debe seleccionar al menos un autor")
    private List<@NotNull(message = "El autor no es válido") Integer> autores;
}
