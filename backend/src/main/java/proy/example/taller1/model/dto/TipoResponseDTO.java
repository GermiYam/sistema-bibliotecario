package proy.example.taller1.model.dto;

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
public class TipoResponseDTO {

    private int codtipo;
    private String nombre;
    private int estado;
    private int sw;
    private String documento;
}
