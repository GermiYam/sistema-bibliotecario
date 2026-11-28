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
public class PersonasPageResponseDTO {

    private List<PersonaGestionDTO> contenido;
    private long totalElementos;
    private int totalPaginas;
    private int paginaActual;
}