package proy.example.taller1.model.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class EjemplarCodigoDTO {

    @NotNull(message = "El nuevo número de inventario es obligatorio")
    @Positive(message = "El nuevo número de inventario debe ser positivo")
    private Integer codinvNuevo;
}
