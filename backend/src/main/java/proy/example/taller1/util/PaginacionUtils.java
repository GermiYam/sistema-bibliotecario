package proy.example.taller1.util;

import java.util.function.Function;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import proy.example.taller1.model.dto.PageResponseDTO;

public final class PaginacionUtils {

    private static final int TAMANO_PAGINA = 10;

    private PaginacionUtils() {
    }

    public static Pageable crearPageable(
            int pagina,
            int tamano,
            String campoOrden) {

        return crearPageable(
                pagina,
                tamano,
                campoOrden,
                TAMANO_PAGINA
        );
    }

    public static Pageable crearPageable(
            int pagina,
            int tamano,
            String campoOrden,
            int tamanoMaximo) {

        int paginaValidada = Math.max(pagina, 0);

        int tamanoValidado =
                (tamano <= 0 || tamano > tamanoMaximo)
                        ? tamanoMaximo
                        : tamano;

        return PageRequest.of(
                paginaValidada,
                tamanoValidado,
                Sort.by(Sort.Direction.ASC, campoOrden)
        );
    }

    public static <E, D> PageResponseDTO<D> aPageResponse(
            Page<E> resultado,
            Function<E, D> mapper) {

        return PageResponseDTO.<D>builder()
                .contenido(
                        resultado.getContent()
                                .stream()
                                .map(mapper)
                                .toList()
                )
                .totalElementos(resultado.getTotalElements())
                .totalPaginas(resultado.getTotalPages())
                .paginaActual(resultado.getNumber())
                .build();
    }
}
