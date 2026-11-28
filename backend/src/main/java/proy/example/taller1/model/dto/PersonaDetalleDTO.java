package proy.example.taller1.model.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class PersonaDetalleDTO {

    private int codper;
    private String nombre;
    private String ap;
    private String am;
    private String genero;
    private String tipoper;
    private int estado;
    private String foto;

    private Integer cedula;

    private List<String> telefonos;

    private String login;
}