package proy.example.taller1.model.dto;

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
public class EditorialRequestDTO {

    @NotBlank(message = "El nombre de la editorial es obligatorio.")
    @Size(max = 40, message = "El nombre de la editorial no puede superar los 40 caracteres.")
    private String nombre;
}
