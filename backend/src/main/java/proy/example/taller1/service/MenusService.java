package proy.example.taller1.service;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Menus;
import proy.example.taller1.model.dto.MenuGestionNombreDTO;
import proy.example.taller1.model.dto.MenuGestionRequestDTO;
import proy.example.taller1.model.dto.MenuGestionResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.MenusRepo;
import proy.example.taller1.specification.MenusSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class MenusService {

    private static final int LONGITUD_MAXIMA_NOMBRE = 40;

    private final MenusRepo menusRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<MenuGestionResponseDTO> buscar(
            String nombre,
            String estado,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String nombreNormalizado =
                CatalogosUtils.normalizarTextoOpcional(nombre);

        Page<Menus> resultado = menusRepo.findAll(
                MenusSpecification.conFiltros(
                        nombreNormalizado,
                        estadoNormalizado
                ),
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "codm"
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional(readOnly = true)
    public MenuGestionNombreDTO obtener(int codm) {
        return aNombreDTO(buscarEntidad(codm));
    }

    @Transactional
    public MenuGestionResponseDTO crear(MenuGestionRequestDTO dto) {

        String nombre = validarDatos(dto);

        validarNombreUnico(nombre, null);

        Menus menu = Menus.builder()
                .nombre(nombre)
                .estado(1)
                .build();

        return aResponseDTO(menusRepo.save(menu));
    }

    @Transactional
    public MenuGestionNombreDTO modificar(
            int codm,
            MenuGestionRequestDTO dto) {

        Menus menu = buscarEntidad(codm);

        String nombre = validarDatos(dto);

        validarNombreUnico(nombre, codm);

        menu.setNombre(nombre);

        return aNombreDTO(menusRepo.save(menu));
    }

    @Transactional
    public void darDeBaja(int codm) {

        Menus menu = buscarEntidad(codm);

        menu.setEstado(0);

        menusRepo.save(menu);
    }

    @Transactional
    public void habilitar(int codm) {

        Menus menu = buscarEntidad(codm);

        menu.setEstado(1);

        menusRepo.save(menu);
    }

    private Menus buscarEntidad(int codm) {

        return menusRepo.findById(codm)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "El menú no existe"
                        )
                );
    }

    private String validarDatos(MenuGestionRequestDTO dto) {

        if (dto == null
                || dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre del menú es obligatorio"
            );
        }

        String nombre = dto.getNombre().trim();

        if (nombre.length() > LONGITUD_MAXIMA_NOMBRE) {

            throw new IllegalArgumentException(
                    "El nombre del menú no puede superar los 40 caracteres"
            );
        }

        return nombre;
    }

    private void validarNombreUnico(String nombre, Integer codmExcluido) {

        menusRepo.findByNombreIgnoreCase(nombre)
                .filter(menu -> codmExcluido == null
                        || menu.getCodm() != codmExcluido)
                .ifPresent(menu -> {
                    throw new IllegalArgumentException(
                            "Ya existe un menú con ese nombre"
                    );
                });
    }

    private MenuGestionResponseDTO aResponseDTO(Menus menu) {

        return MenuGestionResponseDTO.builder()
                .codm(menu.getCodm())
                .nombre(menu.getNombre())
                .estado(menu.getEstado())
                .build();
    }

    private MenuGestionNombreDTO aNombreDTO(Menus menu) {

        return MenuGestionNombreDTO.builder()
                .nombre(menu.getNombre())
                .build();
    }
}
