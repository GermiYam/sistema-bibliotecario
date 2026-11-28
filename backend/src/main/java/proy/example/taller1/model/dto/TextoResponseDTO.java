package proy.example.taller1.model.dto;

import java.time.LocalDate;
import java.util.List;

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
public class TextoResponseDTO {

    private int codt;
    private String titulo;
    private String resumen;
    private String isbn;
    private Integer edicion;
    private LocalDate fechapub;
    private int estado;
    private AreaResponseDTO area;
    private EditorialResponseDTO editorial;
    private List<AutorResponseDTO> autores;
    private List<TipoResponseDTO> tipos;
}
