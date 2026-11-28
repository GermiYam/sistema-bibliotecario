package proy.example.taller1.model.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class PersonaGestionDTO {

    private int codper;
    private String nombre;
    private String ap;
    private String am;
    private int estado;
    private String foto;
    private int tieneUsuario;
}