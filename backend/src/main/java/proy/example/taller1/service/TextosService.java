package proy.example.taller1.service;

import java.io.IOException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Areas;
import proy.example.taller1.model.Autores;
import proy.example.taller1.model.Editoriales;
import proy.example.taller1.model.Textos;
import proy.example.taller1.model.Tipos;
import proy.example.taller1.model.dto.AreaResponseDTO;
import proy.example.taller1.model.dto.AutorResponseDTO;
import proy.example.taller1.model.dto.EditorialResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.TextoRequestDTO;
import proy.example.taller1.model.dto.TextoResponseDTO;
import proy.example.taller1.model.dto.TipoResponseDTO;
import proy.example.taller1.repository.AreasRepo;
import proy.example.taller1.repository.AutoresRepo;
import proy.example.taller1.repository.EditorialesRepo;
import proy.example.taller1.repository.TextosRepo;
import proy.example.taller1.repository.TiposRepo;
import proy.example.taller1.specification.TextosSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class TextosService {

    private static final Logger log =
            LoggerFactory.getLogger(TextosService.class);

    private static final int TAMANO_MAXIMO_PAGINA = 15;
    private static final int LONGITUD_MAXIMA_TITULO = 150;
    private static final int LONGITUD_MAXIMA_RESUMEN = 1000;
    private static final int LONGITUD_MAXIMA_ISBN = 20;
    private static final String PREFIJO_DOCUMENTO = "documento_";

    private final TextosRepo textosRepo;
    private final AreasRepo areasRepo;
    private final EditorialesRepo editorialesRepo;
    private final TiposRepo tiposRepo;
    private final AutoresRepo autoresRepo;
    private final DocumentoService documentoService;

    @Transactional(readOnly = true)
    public PageResponseDTO<TextoResponseDTO> buscar(
            String filtro,
            String estado,
            Integer code,
            Integer coda,
            Integer codtipo,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String filtroNormalizado =
                CatalogosUtils.normalizarTextoOpcional(filtro);

        Page<Textos> resultado = textosRepo.findAll(
                TextosSpecification.conFiltros(
                        filtroNormalizado,
                        estadoNormalizado,
                        code,
                        coda,
                        codtipo
                ),
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "codt",
                        TAMANO_MAXIMO_PAGINA
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional(readOnly = true)
    public TextoResponseDTO obtener(int codt) {

        return aResponseDTO(
                buscarEntidad(codt),
                cargarDocumentos(codt)
        );
    }

    @Transactional
    public TextoResponseDTO crear(
            TextoRequestDTO dto,
            Map<String, MultipartFile> archivos) {

        DatosTexto datos = validarDatos(dto);

        Map<Integer, MultipartFile> archivosPorTipo =
                mapearArchivos(archivos, datos.tiposPorCodigo().keySet());

        Textos texto = Textos.builder()
                .titulo(datos.titulo())
                .resumen(datos.resumen())
                .isbn(datos.isbn())
                .edicion(datos.edicion())
                .fechapub(datos.fechapub())
                .area(datos.area())
                .editorial(datos.editorial())
                .estado(1)
                .autores(new ArrayList<>(datos.autores()))
                .tipos(new ArrayList<>(datos.tipos()))
                .build();

        textosRepo.saveAndFlush(texto);

        List<DocumentoService.DocumentoPendiente> pendientes =
                new ArrayList<>();
        List<DocumentoAEliminar> eliminar = new ArrayList<>();

        registrarSincronizacionArchivos(pendientes, eliminar);

        for (Tipos tipo : datos.tipos()) {
            MultipartFile archivo = archivosPorTipo.get(tipo.getCodtipo());

            if (tipo.getSw() == 1) {
                if (archivo == null) {
                    throw new IllegalArgumentException(
                            "El documento digital es obligatorio para el tipo "
                                    + tipo.getNombre()
                    );
                }

                DocumentoService.DocumentoPendiente pendiente =
                        crearPendiente(
                                archivo,
                                texto.getCodt(),
                                tipo.getCodtipo()
                        );

                pendientes.add(pendiente);

                textosRepo.actualizarDocumento(
                        texto.getCodt(),
                        tipo.getCodtipo(),
                        pendiente.nombreOriginal()
                );
            } else {
                if (archivo != null) {
                    throw new IllegalArgumentException(
                            "El tipo " + tipo.getNombre()
                                    + " es impreso y no admite documento digital"
                    );
                }

                textosRepo.actualizarDocumento(
                        texto.getCodt(),
                        tipo.getCodtipo(),
                        null
                );
            }
        }

        return aResponseDTO(
                texto,
                cargarDocumentos(texto.getCodt())
        );
    }

    @Transactional
    public TextoResponseDTO actualizar(
            int codt,
            TextoRequestDTO dto,
            Map<String, MultipartFile> archivos) {

        Textos texto = buscarEntidad(codt);

        Map<Integer, String> documentosAnteriores =
                cargarDocumentos(codt);

        Set<Integer> tiposAnteriores = new HashSet<>(
                texto.getTipos()
                        .stream()
                        .map(Tipos::getCodtipo)
                        .toList()
        );

        DatosTexto datos = validarDatos(dto);

        Map<Integer, MultipartFile> archivosPorTipo =
                mapearArchivos(archivos, datos.tiposPorCodigo().keySet());

        texto.setTitulo(datos.titulo());
        texto.setResumen(datos.resumen());
        texto.setIsbn(datos.isbn());
        texto.setEdicion(datos.edicion());
        texto.setFechapub(datos.fechapub());
        texto.setArea(datos.area());
        texto.setEditorial(datos.editorial());

        texto.getAutores().clear();
        texto.getAutores().addAll(datos.autores());

        texto.getTipos().clear();
        texto.getTipos().addAll(datos.tipos());

        textosRepo.saveAndFlush(texto);

        List<DocumentoService.DocumentoPendiente> pendientes =
                new ArrayList<>();
        List<DocumentoAEliminar> eliminar = new ArrayList<>();

        registrarSincronizacionArchivos(pendientes, eliminar);

        Set<Integer> tiposSeleccionados = new HashSet<>(
                datos.tiposPorCodigo().keySet()
        );

        for (Tipos tipo : datos.tipos()) {
            int codtipo = tipo.getCodtipo();
            MultipartFile archivo = archivosPorTipo.get(codtipo);
            String documentoAnterior = documentosAnteriores.get(codtipo);

            if (tipo.getSw() == 1) {
                if (archivo != null) {
                    DocumentoService.DocumentoPendiente pendiente =
                            crearPendiente(archivo, codt, codtipo);

                    pendientes.add(pendiente);

                    textosRepo.actualizarDocumento(
                            codt,
                            codtipo,
                            pendiente.nombreOriginal()
                    );
                } else if (documentoAnterior != null
                        && !documentoAnterior.isBlank()) {

                    textosRepo.actualizarDocumento(
                            codt,
                            codtipo,
                            documentoAnterior
                    );
                } else {
                    throw new IllegalArgumentException(
                            "El documento digital es obligatorio para el tipo "
                                    + tipo.getNombre()
                    );
                }
            } else {
                if (archivo != null) {
                    throw new IllegalArgumentException(
                            "El tipo " + tipo.getNombre()
                                    + " es impreso y no admite documento digital"
                    );
                }

                textosRepo.actualizarDocumento(codt, codtipo, null);

                if (documentoAnterior != null
                        && !documentoAnterior.isBlank()) {

                    eliminar.add(new DocumentoAEliminar(codt, codtipo));
                }
            }
        }

        for (Integer codtipoAnterior : tiposAnteriores) {
            if (tiposSeleccionados.contains(codtipoAnterior)) {
                continue;
            }

            String documentoAnterior =
                    documentosAnteriores.get(codtipoAnterior);

            if (documentoAnterior != null
                    && !documentoAnterior.isBlank()) {

                eliminar.add(
                        new DocumentoAEliminar(codt, codtipoAnterior)
                );
            }
        }

        return aResponseDTO(
                texto,
                cargarDocumentos(codt)
        );
    }

    @Transactional
    public void darDeBaja(int codt) {

        Textos texto = buscarEntidad(codt);

        texto.setEstado(0);

        textosRepo.save(texto);
    }

    @Transactional
    public void habilitar(int codt) {

        Textos texto = buscarEntidad(codt);

        texto.setEstado(1);

        textosRepo.save(texto);
    }

    private Textos buscarEntidad(int codt) {

        return textosRepo.findById(codt)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "El texto no existe"
                        )
                );
    }

    private DatosTexto validarDatos(TextoRequestDTO dto) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos del texto son obligatorios"
            );
        }

        String titulo = dto.getTitulo() == null
                ? ""
                : dto.getTitulo().trim();

        if (titulo.isEmpty()) {
            throw new IllegalArgumentException(
                    "El título es obligatorio"
            );
        }

        if (titulo.length() > LONGITUD_MAXIMA_TITULO) {
            throw new IllegalArgumentException(
                    "El título no puede superar los 150 caracteres"
            );
        }

        String resumen =
                CatalogosUtils.normalizarTextoOpcional(dto.getResumen());

        if (resumen != null && resumen.length() > LONGITUD_MAXIMA_RESUMEN) {
            throw new IllegalArgumentException(
                    "El resumen no puede superar los 1000 caracteres"
            );
        }

        String isbn =
                CatalogosUtils.normalizarTextoOpcional(dto.getIsbn());

        if (isbn != null && isbn.length() > LONGITUD_MAXIMA_ISBN) {
            throw new IllegalArgumentException(
                    "El ISBN no puede superar los 20 caracteres"
            );
        }

        if (dto.getEdicion() != null && dto.getEdicion() < 1) {
            throw new IllegalArgumentException(
                    "La edición debe ser mayor o igual a 1"
            );
        }

        Areas area = buscarAreaActiva(dto.getCoda());
        Editoriales editorial =
                buscarEditorialActiva(dto.getCode());

        List<Tipos> tipos = buscarTiposActivos(dto.getCodtipos());
        List<Autores> autores = buscarAutoresActivos(dto.getAutores());

        Map<Integer, Tipos> tiposPorCodigo = new LinkedHashMap<>();

        for (Tipos tipo : tipos) {
            tiposPorCodigo.put(tipo.getCodtipo(), tipo);
        }

        return new DatosTexto(
                titulo,
                resumen,
                isbn,
                dto.getEdicion(),
                dto.getFechapub(),
                area,
                editorial,
                autores,
                tipos,
                tiposPorCodigo
        );
    }

    private Areas buscarAreaActiva(Integer coda) {

        if (coda == null) {
            throw new IllegalArgumentException(
                    "El área es obligatoria"
            );
        }

        Areas area = areasRepo.findById(coda)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "El área no existe"
                        )
                );

        if (area.getEstado() != 1) {
            throw new IllegalArgumentException(
                    "El área está dada de baja"
            );
        }

        return area;
    }

    private Editoriales buscarEditorialActiva(Integer code) {

        if (code == null) {
            throw new IllegalArgumentException(
                    "La editorial es obligatoria"
            );
        }

        Editoriales editorial = editorialesRepo.findById(code)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La editorial no existe"
                        )
                );

        if (editorial.getEstado() != 1) {
            throw new IllegalArgumentException(
                    "La editorial está dada de baja"
            );
        }

        return editorial;
    }

    private List<Tipos> buscarTiposActivos(List<Integer> codtipos) {

        if (codtipos == null || codtipos.isEmpty()) {
            throw new IllegalArgumentException(
                    "Debe seleccionar al menos un tipo"
            );
        }

        Set<Integer> unicos = new LinkedHashSet<>();

        for (Integer codtipo : codtipos) {
            if (codtipo == null) {
                throw new IllegalArgumentException(
                        "El tipo no es válido"
                );
            }

            if (!unicos.add(codtipo)) {
                throw new IllegalArgumentException(
                        "No se puede repetir un tipo"
                );
            }
        }

        List<Tipos> tipos = new ArrayList<>();

        for (Integer codtipo : unicos) {
            Tipos tipo = tiposRepo.findById(codtipo)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "El tipo no existe"
                            )
                    );

            if (tipo.getEstado() != 1) {
                throw new IllegalArgumentException(
                        "El tipo " + tipo.getNombre()
                                + " está dado de baja"
                );
            }

            tipos.add(tipo);
        }

        return tipos;
    }

    private List<Autores> buscarAutoresActivos(List<Integer> codas) {

        if (codas == null || codas.isEmpty()) {
            throw new IllegalArgumentException(
                    "Debe seleccionar al menos un autor"
            );
        }

        Set<Integer> unicos = new LinkedHashSet<>();

        for (Integer coda : codas) {
            if (coda == null) {
                throw new IllegalArgumentException(
                        "El autor no es válido"
                );
            }

            if (!unicos.add(coda)) {
                throw new IllegalArgumentException(
                        "No se puede repetir un autor"
                );
            }
        }

        List<Autores> autores = new ArrayList<>();

        for (Integer coda : unicos) {
            Autores autor = autoresRepo.findById(coda)
                    .orElseThrow(() ->
                            new IllegalArgumentException(
                                    "El autor no existe"
                            )
                    );

            if (autor.getEstado() != 1) {
                throw new IllegalArgumentException(
                        "El autor está dado de baja"
                );
            }

            autores.add(autor);
        }

        return autores;
    }

    private Map<Integer, MultipartFile> mapearArchivos(
            Map<String, MultipartFile> archivos,
            Set<Integer> codtiposSeleccionados) {

        Map<Integer, MultipartFile> resultado = new HashMap<>();

        if (archivos == null || archivos.isEmpty()) {
            return resultado;
        }

        for (Map.Entry<String, MultipartFile> entrada : archivos.entrySet()) {
            String nombreParte = entrada.getKey();

            if (nombreParte == null
                    || !nombreParte.startsWith(PREFIJO_DOCUMENTO)) {

                throw new IllegalArgumentException(
                        "El archivo " + nombreParte
                                + " no corresponde a un documento digital"
                );
            }

            String valor = nombreParte.substring(
                    PREFIJO_DOCUMENTO.length()
            );

            int codtipo;

            try {
                codtipo = Integer.parseInt(valor);
            } catch (NumberFormatException ex) {
                throw new IllegalArgumentException(
                        "El archivo no corresponde a un tipo válido"
                );
            }

            if (!codtiposSeleccionados.contains(codtipo)) {
                throw new IllegalArgumentException(
                        "El archivo corresponde a un tipo no seleccionado"
                );
            }

            resultado.put(codtipo, entrada.getValue());
        }

        return resultado;
    }

    private DocumentoService.DocumentoPendiente crearPendiente(
            MultipartFile archivo,
            int codt,
            int codtipo) {

        try {
            return documentoService.crearTemporal(
                    archivo,
                    codt,
                    codtipo
            );
        } catch (IOException ex) {
            throw new IllegalArgumentException(
                    "No se pudo guardar el documento digital. "
                            + "Verifica que la carpeta configurada exista y permita escritura.",
                    ex
            );
        }
    }

    private void registrarSincronizacionArchivos(
            List<DocumentoService.DocumentoPendiente> pendientes,
            List<DocumentoAEliminar> eliminar) {

        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            throw new IllegalStateException(
                    "La gestión de documentos requiere una transacción activa"
            );
        }

        List<DocumentoService.CambioArchivo> cambiosAplicados =
                new ArrayList<>();

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void beforeCommit(boolean readOnly) {

                        for (DocumentoService.DocumentoPendiente pendiente
                                : pendientes) {
                            DocumentoService.CambioArchivo cambio =
                                    documentoService.nuevoCambioInstalacion(
                                            pendiente
                                    );
                            cambiosAplicados.add(cambio);
                            try {
                                documentoService.aplicarCambio(cambio);
                            } catch (IOException ex) {
                                throw new IllegalStateException(
                                        "No se pudo dejar listo el documento "
                                                + pendiente.nombreOriginal(),
                                        ex
                                );
                            }
                        }

                        for (DocumentoAEliminar documento : eliminar) {
                            DocumentoService.CambioArchivo cambio =
                                    documentoService.nuevoCambioEliminacion(
                                            documento.codt(),
                                            documento.codtipo()
                                    );
                            cambiosAplicados.add(cambio);
                            try {
                                documentoService.aplicarCambio(cambio);
                            } catch (IOException ex) {
                                throw new IllegalStateException(
                                        "No se pudo retirar el documento del tipo "
                                                + documento.codtipo(),
                                        ex
                                );
                            }
                        }
                    }

                    @Override
                    public void afterCompletion(int status) {

                        if (status == TransactionSynchronization.STATUS_COMMITTED) {
                            for (DocumentoService.CambioArchivo cambio
                                    : cambiosAplicados) {
                                try {
                                    documentoService.confirmarCambio(cambio);
                                } catch (IOException ex) {
                                    log.error(
                                            "No se pudo limpiar el respaldo del documento "
                                                    + cambio.rutaFinal(),
                                            ex
                                    );
                                }
                            }
                            return;
                        }

                        for (int i = cambiosAplicados.size() - 1; i >= 0; i--) {
                            DocumentoService.CambioArchivo cambio =
                                    cambiosAplicados.get(i);
                            try {
                                documentoService.revertirCambio(cambio);
                            } catch (IOException ex) {
                                log.error(
                                        "No se pudo restaurar el archivo "
                                                + cambio.rutaFinal(),
                                        ex
                                );
                            }
                        }

                        for (DocumentoService.DocumentoPendiente pendiente
                                : pendientes) {
                            try {
                                documentoService.eliminarTemporal(pendiente);
                            } catch (IOException ex) {
                                log.error(
                                        "No se pudo eliminar el archivo temporal "
                                                + pendiente.rutaTemporal(),
                                        ex
                                );
                            }
                        }
                    }
                }
        );
    }

    private Map<Integer, String> cargarDocumentos(int codt) {

        Map<Integer, String> documentos = new HashMap<>();

        for (Object[] fila : textosRepo.buscarDocumentos(codt)) {
            if (fila == null || fila.length < 2 || fila[0] == null) {
                continue;
            }

            int codtipo = ((Number) fila[0]).intValue();

            documentos.put(
                    codtipo,
                    fila[1] == null ? null : fila[1].toString()
            );
        }

        return documentos;
    }

    private TextoResponseDTO aResponseDTO(Textos texto) {

        return aResponseDTO(texto, Map.of());
    }

    private TextoResponseDTO aResponseDTO(
            Textos texto,
            Map<Integer, String> documentos) {

        return TextoResponseDTO.builder()
                .codt(texto.getCodt())
                .titulo(texto.getTitulo())
                .resumen(texto.getResumen())
                .isbn(texto.getIsbn())
                .edicion(texto.getEdicion())
                .fechapub(texto.getFechapub())
                .estado(texto.getEstado())
                .area(aAreaDTO(texto.getArea()))
                .editorial(aEditorialDTO(texto.getEditorial()))
                .autores(
                        texto.getAutores()
                                .stream()
                                .map(this::aAutorDTO)
                                .toList()
                )
                .tipos(
                        texto.getTipos()
                                .stream()
                                .map(tipo -> aTipoDTO(
                                        tipo,
                                        documentos.get(tipo.getCodtipo())
                                ))
                                .toList()
                )
                .build();
    }

    private AreaResponseDTO aAreaDTO(Areas area) {

        return AreaResponseDTO.builder()
                .coda(area.getCoda())
                .nombre(area.getNombre())
                .estado(area.getEstado())
                .build();
    }

    private EditorialResponseDTO aEditorialDTO(Editoriales editorial) {

        return EditorialResponseDTO.builder()
                .code(editorial.getCode())
                .nombre(editorial.getNombre())
                .estado(editorial.getEstado())
                .build();
    }

    private AutorResponseDTO aAutorDTO(Autores autor) {

        return AutorResponseDTO.builder()
                .coda(autor.getCoda())
                .nombre(autor.getNombre())
                .ap(autor.getAp())
                .am(autor.getAm())
                .genero(autor.getGenero())
                .estado(autor.getEstado())
                .build();
    }

    private TipoResponseDTO aTipoDTO(
            Tipos tipo,
            String documento) {

        return TipoResponseDTO.builder()
                .codtipo(tipo.getCodtipo())
                .nombre(tipo.getNombre())
                .estado(tipo.getEstado())
                .sw(tipo.getSw())
                .documento(documento)
                .build();
    }

    private record DatosTexto(
            String titulo,
            String resumen,
            String isbn,
            Integer edicion,
            LocalDate fechapub,
            Areas area,
            Editoriales editorial,
            List<Autores> autores,
            List<Tipos> tipos,
            Map<Integer, Tipos> tiposPorCodigo) {
    }

    private record DocumentoAEliminar(int codt, int codtipo) {
    }
}
