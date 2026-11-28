package proy.example.taller1.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Tipos;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.TipoEdicionDTO;
import proy.example.taller1.model.dto.TipoRequestDTO;
import proy.example.taller1.model.dto.TipoResponseDTO;
import proy.example.taller1.repository.TiposRepo;
import proy.example.taller1.specification.TiposSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class TiposService {

    private final TiposRepo tiposRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<TipoResponseDTO> buscar(
            String nombre,
            String estado,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String nombreNormalizado =
                CatalogosUtils.normalizarTextoOpcional(nombre);

        Page<Tipos> resultado = tiposRepo.findAll(
                TiposSpecification.conFiltros(
                        nombreNormalizado,
                        estadoNormalizado
                ),
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "codtipo"
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional(readOnly = true)
    public List<TipoResponseDTO> listarOpciones() {

        return tiposRepo.findByEstadoOrderByNombreAsc(1)
                .stream()
                .map(this::aResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public TipoEdicionDTO obtener(int codtipo) {
        return aEdicionDTO(buscarEntidad(codtipo));
    }

    @Transactional
    public TipoResponseDTO crear(TipoRequestDTO dto) {

        validarDatos(dto);

        Tipos tipo = Tipos.builder()
                .nombre(dto.getNombre().trim())
                .estado(1)
                .sw(dto.getSw())
                .build();

        return aResponseDTO(tiposRepo.save(tipo));
    }

    @Transactional
    public TipoEdicionDTO modificar(
            int codtipo,
            TipoRequestDTO dto) {

        Tipos tipo = buscarEntidad(codtipo);

        validarDatos(dto);

        tipo.setNombre(dto.getNombre().trim());
        tipo.setSw(dto.getSw());

        return aEdicionDTO(tiposRepo.save(tipo));
    }

    @Transactional
    public void darDeBaja(int codtipo) {

        Tipos tipo = buscarEntidad(codtipo);

        tipo.setEstado(0);

        tiposRepo.save(tipo);
    }

    @Transactional
    public void habilitar(int codtipo) {

        Tipos tipo = buscarEntidad(codtipo);

        tipo.setEstado(1);

        tiposRepo.save(tipo);
    }

    private Tipos buscarEntidad(int codtipo) {

        return tiposRepo.findById(codtipo)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "El tipo no existe"
                        )
                );
    }

    private void validarDatos(TipoRequestDTO dto) {

        if (dto == null
                || dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre del tipo es obligatorio"
            );
        }

        if (dto.getNombre().trim().length() > 40) {

            throw new IllegalArgumentException(
                    "El nombre del tipo no puede superar los 40 caracteres"
            );
        }

        if (dto.getSw() < 0 || dto.getSw() > 1) {

            throw new IllegalArgumentException(
                    "El campo sw debe ser 0 o 1"
            );
        }
    }

    private TipoResponseDTO aResponseDTO(Tipos tipo) {

        return TipoResponseDTO.builder()
                .codtipo(tipo.getCodtipo())
                .nombre(tipo.getNombre())
                .estado(tipo.getEstado())
                .sw(tipo.getSw())
                .build();
    }

    private TipoEdicionDTO aEdicionDTO(Tipos tipo) {

        return TipoEdicionDTO.builder()
                .nombre(tipo.getNombre())
                .sw(tipo.getSw())
                .build();
    }
}
