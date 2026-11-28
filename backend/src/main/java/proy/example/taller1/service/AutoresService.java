package proy.example.taller1.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Autores;
import proy.example.taller1.model.dto.AutorEdicionDTO;
import proy.example.taller1.model.dto.AutorRequestDTO;
import proy.example.taller1.model.dto.AutorResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.AutoresRepo;
import proy.example.taller1.specification.AutoresSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class AutoresService {

    private static final int LONGITUD_MAXIMA_NOMBRE = 60;
    private static final int LONGITUD_MAXIMA_APELLIDO = 40;

    private final AutoresRepo autoresRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<AutorResponseDTO> buscar(
            String nombre,
            String estado,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String nombreNormalizado =
                CatalogosUtils.normalizarTextoOpcional(nombre);

        Page<Autores> resultado = autoresRepo.findAll(
                AutoresSpecification.conFiltros(
                        nombreNormalizado,
                        estadoNormalizado
                ),
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "coda"
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional(readOnly = true)
    public List<AutorResponseDTO> listarOpciones() {

        return autoresRepo.findByEstadoOrderByApAscAmAscNombreAsc(1)
                .stream()
                .map(this::aResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public AutorEdicionDTO obtener(int coda) {
        return aEdicionDTO(buscarEntidad(coda));
    }

    @Transactional
    public AutorResponseDTO crear(AutorRequestDTO dto) {

        validarDatos(dto);

        Autores autor = Autores.builder()
                .nombre(dto.getNombre().trim())
                .ap(CatalogosUtils.normalizarTextoOpcional(dto.getAp()))
                .am(CatalogosUtils.normalizarTextoOpcional(dto.getAm()))
                .genero(CatalogosUtils.normalizarGenero(dto.getGenero()))
                .estado(1)
                .build();

        return aResponseDTO(autoresRepo.save(autor));
    }

    @Transactional
    public AutorEdicionDTO modificar(
            int coda,
            AutorRequestDTO dto) {

        Autores autor = buscarEntidad(coda);

        validarDatos(dto);

        autor.setNombre(dto.getNombre().trim());
        autor.setAp(CatalogosUtils.normalizarTextoOpcional(dto.getAp()));
        autor.setAm(CatalogosUtils.normalizarTextoOpcional(dto.getAm()));
        autor.setGenero(CatalogosUtils.normalizarGenero(dto.getGenero()));

        return aEdicionDTO(autoresRepo.save(autor));
    }

    @Transactional
    public void darDeBaja(int coda) {

        Autores autor = buscarEntidad(coda);

        autor.setEstado(0);

        autoresRepo.save(autor);
    }

    @Transactional
    public void habilitar(int coda) {

        Autores autor = buscarEntidad(coda);

        autor.setEstado(1);

        autoresRepo.save(autor);
    }

    private Autores buscarEntidad(int coda) {

        return autoresRepo.findById(coda)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "El autor no existe"
                        )
                );
    }

    private void validarDatos(AutorRequestDTO dto) {

        if (dto == null
                || dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre del autor es obligatorio"
            );
        }

        if (dto.getNombre().trim().length() > LONGITUD_MAXIMA_NOMBRE) {

            throw new IllegalArgumentException(
                    "El nombre del autor no puede superar los 60 caracteres"
            );
        }

        if (dto.getAp() != null
                && dto.getAp().trim().length() > LONGITUD_MAXIMA_APELLIDO) {

            throw new IllegalArgumentException(
                    "El apellido paterno no puede superar los 40 caracteres"
            );
        }

        if (dto.getAm() != null
                && dto.getAm().trim().length() > LONGITUD_MAXIMA_APELLIDO) {

            throw new IllegalArgumentException(
                    "El apellido materno no puede superar los 40 caracteres"
            );
        }

        if (dto.getGenero() != null
                && !dto.getGenero().trim().isEmpty()) {

            String genero = dto.getGenero().trim().toUpperCase();

            if (!genero.equals("M") && !genero.equals("F")) {

                throw new IllegalArgumentException(
                        "El género debe ser M o F"
                );
            }
        }
    }

    private AutorResponseDTO aResponseDTO(Autores autor) {

        return AutorResponseDTO.builder()
                .coda(autor.getCoda())
                .nombre(autor.getNombre())
                .ap(autor.getAp())
                .am(autor.getAm())
                .genero(autor.getGenero())
                .estado(autor.getEstado())
                .build();
    }

    private AutorEdicionDTO aEdicionDTO(Autores autor) {

        return AutorEdicionDTO.builder()
                .nombre(autor.getNombre())
                .ap(autor.getAp())
                .am(autor.getAm())
                .genero(autor.getGenero())
                .build();
    }
}
