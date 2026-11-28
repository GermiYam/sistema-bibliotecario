package proy.example.taller1.service;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.dto.DocumentoDigitalBusquedaDTO;
import proy.example.taller1.model.dto.DocumentoDigitalFilaDTO;
import proy.example.taller1.model.dto.EjemplarBusquedaDTO;
import proy.example.taller1.model.dto.EjemplarBusquedaFilaDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.BusquedaEjemplaresDigitalesRepo;

@Service
@RequiredArgsConstructor
public class BusquedaEjemplaresDigitalesService {

    private static final int TAMANO_MAXIMO = 10;

    private final BusquedaEjemplaresDigitalesRepo repo;
    private final DocumentoService documentoService;

    @Transactional(readOnly = true)
    public PageResponseDTO<EjemplarBusquedaDTO> buscar(
            String titulo,
            String autor,
            Integer coda,
            Integer code,
            Integer codtipo,
            int pagina,
            int tamano) {

        String tituloNormalizado = normalizarTexto(titulo);
        String autorNormalizado = normalizarTexto(autor);
        Integer codaNormalizada = normalizarCodigo(coda);
        Integer codeNormalizado = normalizarCodigo(code);
        Integer codtipoNormalizado = normalizarCodigo(codtipo);
        int paginaValidada = Math.max(pagina, 0);
        int tamanoValidado = validarTamano(tamano);

        long total = repo.contar(
                tituloNormalizado,
                autorNormalizado,
                codaNormalizada,
                codeNormalizado,
                codtipoNormalizado
        );
        List<EjemplarBusquedaFilaDTO> filas = repo.buscar(
                tituloNormalizado,
                autorNormalizado,
                codaNormalizada,
                codeNormalizado,
                codtipoNormalizado,
                tamanoValidado,
                (long) paginaValidada * tamanoValidado
        );

        Map<Integer, List<DocumentoDigitalBusquedaDTO>> documentosPorTexto =
                new LinkedHashMap<>();
        List<Integer> codigos = filas.stream()
                .map(EjemplarBusquedaFilaDTO::codt)
                .toList();
        for (DocumentoDigitalFilaDTO documento : repo.buscarDocumentos(codigos)) {
            documentosPorTexto.computeIfAbsent(
                    documento.codt(),
                    ignorado -> new ArrayList<>()
            ).add(new DocumentoDigitalBusquedaDTO(
                    documento.codtipo(),
                    documento.tipo(),
                    documentoService.existeDocumento(
                            documento.codt(),
                            documento.codtipo()
                    )
            ));
        }

        List<EjemplarBusquedaDTO> contenido = filas.stream()
                .map(fila -> new EjemplarBusquedaDTO(
                        fila.codt(),
                        fila.titulo(),
                        fila.autores(),
                        fila.editorial(),
                        fila.fechaPublicacion(),
                        fila.area(),
                        fila.tipos(),
                        fila.ejemplaresFisicos(),
                        fila.ejemplaresFisicosDisponibles(),
                        documentosPorTexto.getOrDefault(fila.codt(), List.of())
                ))
                .toList();

        return PageResponseDTO.<EjemplarBusquedaDTO>builder()
                .contenido(contenido)
                .totalElementos(total)
                .totalPaginas(calcularPaginas(total, tamanoValidado))
                .paginaActual(paginaValidada)
                .build();
    }

    @Transactional(readOnly = true)
    public ArchivoDigital obtenerDocumento(int codt, int codtipo) {
        if (codt <= 0 || codtipo <= 0) {
            throw new RecursoNoEncontradoException(
                    "El documento digital solicitado no existe"
            );
        }

        String nombreArchivo = repo.buscarDocumentoDigital(codt, codtipo)
                .filter(nombre -> !nombre.isBlank())
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El documento digital solicitado no existe"
                ));
        Path ruta = documentoService.rutaDocumento(codt, codtipo);
        if (!documentoService.existeDocumento(codt, codtipo)) {
            throw new RecursoNoEncontradoException(
                    "El archivo digital no está disponible en el servidor"
            );
        }

        return new ArchivoDigital(ruta, nombreArchivo);
    }

    private String normalizarTexto(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    private Integer normalizarCodigo(Integer codigo) {
        return codigo == null || codigo <= 0 ? null : codigo;
    }

    private int validarTamano(int tamano) {
        return tamano <= 0 || tamano > TAMANO_MAXIMO ? TAMANO_MAXIMO : tamano;
    }

    private int calcularPaginas(long total, int tamano) {
        return (int) ((total + tamano - 1) / tamano);
    }

    public record ArchivoDigital(Path ruta, String nombreArchivo) { }
}
