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
public class AutorRequestDTO {

    @NotBlank(message = "El nombre del autor es obligatorio.")
    @Size(max = 60, message = "El nombre del autor no puede superar los 60 caracteres.")
    private String nombre;

    @Size(max = 40, message = "El apellido paterno no puede superar los 40 caracteres.")
    private String ap;

    @Size(max = 40, message = "El apellido materno no puede superar los 40 caracteres.")
    private String am;

    @Size(max = 1, message = "El género debe ser M o F.")
    private String genero;
}
