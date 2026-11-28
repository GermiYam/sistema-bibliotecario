package proy.example.taller1.model.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class TipoRequestDTO {

    @NotBlank(message = "El nombre del tipo es obligatorio.")
    @Size(max = 40, message = "El nombre del tipo no puede superar los 40 caracteres.")
    private String nombre;

    @Min(value = 0, message = "El campo sw debe ser 0 o 1.")
    @Max(value = 1, message = "El campo sw debe ser 0 o 1.")
    private int sw;
}
