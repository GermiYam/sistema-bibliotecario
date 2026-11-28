package proy.example.taller1.service;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Editoriales;
import proy.example.taller1.model.dto.EditorialNombreDTO;
import proy.example.taller1.model.dto.EditorialRequestDTO;
import proy.example.taller1.model.dto.EditorialResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.EditorialesRepo;
import proy.example.taller1.specification.EditorialesSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class EditorialesService {

    private static final int LONGITUD_MAXIMA_NOMBRE = 40;

    private final EditorialesRepo editorialesRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<EditorialResponseDTO> buscar(
            String nombre,
            String estado,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String nombreNormalizado =
                CatalogosUtils.normalizarTextoOpcional(nombre);

        Page<Editoriales> resultado = editorialesRepo.findAll(
                EditorialesSpecification.conFiltros(
                        nombreNormalizado,
                        estadoNormalizado
                ),
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "code"
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional(readOnly = true)
    public List<EditorialResponseDTO> listarOpciones() {

        return editorialesRepo.findByEstadoOrderByNombreAsc(1)
                .stream()
                .map(this::aResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public EditorialNombreDTO obtener(int code) {
        return aNombreDTO(buscarEntidad(code));
    }

    @Transactional
    public EditorialResponseDTO crear(EditorialRequestDTO dto) {

        validarNombre(dto);

        Editoriales editorial = Editoriales.builder()
                .nombre(dto.getNombre().trim())
                .estado(1)
                .build();

        return aResponseDTO(editorialesRepo.save(editorial));
    }

    @Transactional
    public EditorialNombreDTO modificar(
            int code,
            EditorialRequestDTO dto) {

        Editoriales editorial = buscarEntidad(code);

        validarNombre(dto);

        editorial.setNombre(dto.getNombre().trim());

        return aNombreDTO(editorialesRepo.save(editorial));
    }

    @Transactional
    public void darDeBaja(int code) {

        Editoriales editorial = buscarEntidad(code);

        editorial.setEstado(0);

        editorialesRepo.save(editorial);
    }

    @Transactional
    public void habilitar(int code) {

        Editoriales editorial = buscarEntidad(code);

        editorial.setEstado(1);

        editorialesRepo.save(editorial);
    }

    private Editoriales buscarEntidad(int code) {

        return editorialesRepo.findById(code)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "La editorial no existe"
                        )
                );
    }

    private void validarNombre(EditorialRequestDTO dto) {

        if (dto == null
                || dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre de la editorial es obligatorio"
            );
        }

        if (dto.getNombre().trim().length() > LONGITUD_MAXIMA_NOMBRE) {

            throw new IllegalArgumentException(
                    "El nombre de la editorial no puede superar los 40 caracteres"
            );
        }
    }

    private EditorialResponseDTO aResponseDTO(Editoriales editorial) {

        return EditorialResponseDTO.builder()
                .code(editorial.getCode())
                .nombre(editorial.getNombre())
                .estado(editorial.getEstado())
                .build();
    }

    private EditorialNombreDTO aNombreDTO(Editoriales editorial) {

        return EditorialNombreDTO.builder()
                .nombre(editorial.getNombre())
                .build();
    }
}
