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
public class MenuGestionRequestDTO {

    @NotBlank(message = "El nombre del menú es obligatorio.")
    @Size(max = 40, message = "El nombre del menú no puede superar los 40 caracteres.")
    private String nombre;
}
