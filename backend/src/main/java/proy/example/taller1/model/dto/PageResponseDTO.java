package proy.example.taller1.model.dto;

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
public class PageResponseDTO<T> {

    private List<T> contenido;
    private long totalElementos;
    private int totalPaginas;
    private int paginaActual;
}
