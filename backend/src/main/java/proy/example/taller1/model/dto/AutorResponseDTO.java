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
public class AutorResponseDTO {

    private int coda;
    private String nombre;
    private String ap;
    private String am;
    private String genero;
    private int estado;
}
