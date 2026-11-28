package proy.example.taller1.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Areas;
import proy.example.taller1.model.dto.AreaNombreDTO;
import proy.example.taller1.model.dto.AreaRequestDTO;
import proy.example.taller1.model.dto.AreaResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.AreasRepo;
import proy.example.taller1.specification.AreasSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class AreasService {

    private static final int LONGITUD_MAXIMA_NOMBRE = 40;

    private final AreasRepo areasRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<AreaResponseDTO> buscar(
            String nombre,
            String estado,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String nombreNormalizado =
                CatalogosUtils.normalizarTextoOpcional(nombre);

        Page<Areas> resultado = areasRepo.findAll(
                AreasSpecification.conFiltros(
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
    public List<AreaResponseDTO> listarOpciones() {

        return areasRepo.findByEstadoOrderByNombreAsc(1)
                .stream()
                .map(this::aResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public AreaNombreDTO obtener(int coda) {
        return aNombreDTO(buscarEntidad(coda));
    }

    @Transactional
    public AreaResponseDTO crear(AreaRequestDTO dto) {

        validarDatos(dto);

        Areas area = Areas.builder()
                .nombre(dto.getNombre().trim())
                .estado(1)
                .build();

        return aResponseDTO(areasRepo.save(area));
    }

    @Transactional
    public AreaNombreDTO modificar(
            int coda,
            AreaRequestDTO dto) {

        Areas area = buscarEntidad(coda);

        validarDatos(dto);

        area.setNombre(dto.getNombre().trim());

        return aNombreDTO(areasRepo.save(area));
    }

    @Transactional
    public void darDeBaja(int coda) {

        Areas area = buscarEntidad(coda);

        area.setEstado(0);

        areasRepo.save(area);
    }

    @Transactional
    public void habilitar(int coda) {

        Areas area = buscarEntidad(coda);

        area.setEstado(1);

        areasRepo.save(area);
    }

    private Areas buscarEntidad(int coda) {

        return areasRepo.findById(coda)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "El área no existe"
                        )
                );
    }

    private void validarDatos(AreaRequestDTO dto) {

        if (dto == null
                || dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre del área es obligatorio"
            );
        }

        if (dto.getNombre().trim().length() > LONGITUD_MAXIMA_NOMBRE) {

            throw new IllegalArgumentException(
                    "El nombre del área no puede superar los 40 caracteres"
            );
        }
    }

    private AreaResponseDTO aResponseDTO(Areas area) {

        return AreaResponseDTO.builder()
                .coda(area.getCoda())
                .nombre(area.getNombre())
                .estado(area.getEstado())
                .build();
    }

    private AreaNombreDTO aNombreDTO(Areas area) {

        return AreaNombreDTO.builder()
                .nombre(area.getNombre())
                .build();
    }
}
