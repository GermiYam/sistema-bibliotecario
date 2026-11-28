package proy.example.taller1.service;

import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Roles;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.RolNombreDTO;
import proy.example.taller1.model.dto.RolRequestDTO;
import proy.example.taller1.model.dto.RolResponseDTO;
import proy.example.taller1.repository.RolesRepo;
import proy.example.taller1.specification.RolesSpecification;
import proy.example.taller1.util.CatalogosUtils;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class RolesService {

    private static final int LONGITUD_MAXIMA_NOMBRE = 40;
    private static final int TAMANO_MAXIMO_PAGINA = 15;
    private static final String PREFIJO_ROL = "ROLE_";
    private static final String NOMBRE_ROL_ADMIN = "ROLE_ADMIN";

    private final RolesRepo rolesRepo;

    @Transactional(readOnly = true)
    public PageResponseDTO<RolResponseDTO> buscar(
            String nombre,
            String estado,
            int pagina,
            int tamano) {

        String estadoNormalizado =
                CatalogosUtils.normalizarEstado(estado);

        String nombreNormalizado =
                CatalogosUtils.normalizarTextoOpcional(nombre);

        Page<Roles> resultado = rolesRepo.findAll(
                RolesSpecification.conFiltros(
                        nombreNormalizado,
                        estadoNormalizado
                ),
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "codr",
                        TAMANO_MAXIMO_PAGINA
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional(readOnly = true)
    public RolNombreDTO obtener(int codr) {
        return aNombreDTO(buscarEntidad(codr));
    }

    @Transactional
    public RolResponseDTO crear(RolRequestDTO dto) {

        String nombre = validarDatos(dto);

        validarNombreUnico(nombre, null);

        Roles rol = Roles.builder()
                .nombre(nombre)
                .estado(1)
                .build();

        return aResponseDTO(rolesRepo.save(rol));
    }

    @Transactional
    public RolNombreDTO modificar(
            int codr,
            RolRequestDTO dto) {

        Roles rol = buscarEntidad(codr);

        String nombre = validarDatos(dto);

        if (rol.getNombre().equals(NOMBRE_ROL_ADMIN)
                && !nombre.equals(NOMBRE_ROL_ADMIN)) {

            throw new IllegalArgumentException(
                    "No se puede modificar el nombre del rol ROLE_ADMIN"
            );
        }

        validarNombreUnico(nombre, codr);

        rol.setNombre(nombre);

        return aNombreDTO(rolesRepo.save(rol));
    }

    @Transactional
    public void darDeBaja(int codr) {

        Roles rol = buscarEntidad(codr);

        if (rol.getNombre().equals(NOMBRE_ROL_ADMIN)) {
            throw new IllegalArgumentException(
                    "No se puede dar de baja el rol ROLE_ADMIN"
            );
        }

        rol.setEstado(0);

        rolesRepo.save(rol);
    }

    @Transactional
    public void habilitar(int codr) {

        Roles rol = buscarEntidad(codr);

        rol.setEstado(1);

        rolesRepo.save(rol);
    }

    private Roles buscarEntidad(int codr) {

        return rolesRepo.findById(codr)
                .orElseThrow(() ->
                        new RecursoNoEncontradoException(
                                "El rol no existe"
                        )
                );
    }

    private String validarDatos(RolRequestDTO dto) {

        if (dto == null
                || dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre del rol es obligatorio"
            );
        }

        String nombre = dto.getNombre().trim().toUpperCase();

        if (nombre.length() > LONGITUD_MAXIMA_NOMBRE) {

            throw new IllegalArgumentException(
                    "El nombre del rol no puede superar los 40 caracteres"
            );
        }

        if (!nombre.startsWith(PREFIJO_ROL)
                || nombre.length() == PREFIJO_ROL.length()) {

            throw new IllegalArgumentException(
                    "El nombre del rol debe iniciar con ROLE_ y tener un nombre después del prefijo"
            );
        }

        return nombre;
    }

    private void validarNombreUnico(String nombre, Integer codrExcluido) {

        rolesRepo.findByNombreIgnoreCase(nombre)
                .filter(rol -> codrExcluido == null
                        || rol.getCodr() != codrExcluido)
                .ifPresent(rol -> {
                    throw new IllegalArgumentException(
                            "Ya existe un rol con ese nombre"
                    );
                });
    }

    private RolResponseDTO aResponseDTO(Roles rol) {

        return RolResponseDTO.builder()
                .codr(rol.getCodr())
                .nombre(rol.getNombre())
                .estado(rol.getEstado())
                .build();
    }

    private RolNombreDTO aNombreDTO(Roles rol) {

        return RolNombreDTO.builder()
                .nombre(rol.getNombre())
                .build();
    }
}
