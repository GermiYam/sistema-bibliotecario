package proy.example.taller1.service;

import org.springframework.data.domain.Page;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.exception.ConflictoEstadoException;
import proy.example.taller1.exception.RecursoNoEncontradoException;
import proy.example.taller1.model.Ejemplares;
import proy.example.taller1.model.dto.EjemplarResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.repository.EjemplaresRepo;
import proy.example.taller1.repository.TextosRepo;
import proy.example.taller1.util.PaginacionUtils;

@Service
@RequiredArgsConstructor
public class EjemplaresService {

    private static final int TAMANO_MAXIMO_PAGINA = 10;

    private final EjemplaresRepo ejemplaresRepo;
    private final TextosRepo textosRepo;

    @Transactional
    public void crear(int codt, int codinv, String login) {

        if (login == null || login.isBlank()) {
            throw new IllegalArgumentException(
                    "No se pudo identificar al usuario autenticado"
            );
        }
        if (!textosRepo.existsById(codt)) {
            throw new RecursoNoEncontradoException("El texto no existe");
        }
        if (ejemplaresRepo.existsById(codinv)) {
            throw new ConflictoEstadoException(
                    "El número de inventario está ocupado"
            );
        }

        Ejemplares ejemplar = Ejemplares.builder()
                .codinv(codinv)
                .disponible(1)
                .estado(1)
                .codt(codt)
                .perResp(login)
                .perAnula(null)
                .build();

        try {
            ejemplaresRepo.saveAndFlush(ejemplar);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictoEstadoException(
                    "El número de inventario está ocupado"
            );
        }
    }

    @Transactional
    public void modificarCodigo(int anterior, int nuevo) {

        if (anterior == nuevo) {
            throw new IllegalArgumentException(
                    "El nuevo número debe ser diferente al dato anterior"
            );
        }

        buscarEntidad(anterior);
        if (ejemplaresRepo.existsById(nuevo)) {
            throw new ConflictoEstadoException(
                    "El número de inventario está ocupado"
            );
        }
        if (ejemplaresRepo.tienePrestamosODevoluciones(anterior)) {
            throw new ConflictoEstadoException(
                    "No se puede cambiar el número: el ejemplar tiene préstamos o devoluciones asociados"
            );
        }

        try {
            int actualizados = ejemplaresRepo.actualizarCodigo(anterior, nuevo);
            if (actualizados == 1) {
                return;
            }
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictoEstadoException(
                    "No se pudo cambiar el número de inventario. Comprueba que no esté repetido ni tenga movimientos asociados"
            );
        }

        throw new ConflictoEstadoException(
                "No se pudo actualizar el número de inventario"
        );
    }

    @Transactional(readOnly = true)
    public PageResponseDTO<EjemplarResponseDTO> listar(
            int codt,
            String estado,
            int pagina,
            int tamano) {

        if (!textosRepo.existsById(codt)) {
            throw new RecursoNoEncontradoException("El texto no existe");
        }

        int estadoNormalizado = normalizarEstado(estado);
        Page<Ejemplares> resultado = ejemplaresRepo.findByCodtAndEstado(
                codt,
                estadoNormalizado,
                PaginacionUtils.crearPageable(
                        pagina,
                        tamano,
                        "codinv",
                        TAMANO_MAXIMO_PAGINA
                )
        );

        return PaginacionUtils.aPageResponse(
                resultado,
                this::aResponseDTO
        );
    }

    @Transactional
    public void darDeBaja(int codinv, String login) {

        if (login == null || login.isBlank()) {
            throw new IllegalArgumentException(
                    "No se pudo identificar al usuario autenticado"
            );
        }

        int actualizados = ejemplaresRepo.darDeBajaSiEstaLibre(codinv, login);
        if (actualizados == 1) {
            return;
        }

        Ejemplares ejemplar = buscarEntidad(codinv);
        if (ejemplar.getEstado() == 0) {
            throw new ConflictoEstadoException(
                    "El ejemplar ya está dado de baja"
            );
        }
        if (ejemplar.getDisponible() == 0) {
            throw new ConflictoEstadoException(
                    "No se puede dar de baja un ejemplar ocupado"
            );
        }

        throw new ConflictoEstadoException(
                "No se pudo dar de baja el ejemplar; vuelve a intentarlo"
        );
    }

    @Transactional
    public void habilitar(int codinv) {

        int actualizados = ejemplaresRepo.habilitarSiEstaDeBaja(codinv);
        if (actualizados == 1) {
            return;
        }

        Ejemplares ejemplar = buscarEntidad(codinv);
        if (ejemplar.getEstado() == 1) {
            throw new ConflictoEstadoException(
                    "El ejemplar ya está activo"
            );
        }

        throw new ConflictoEstadoException(
                "No se pudo habilitar el ejemplar; vuelve a intentarlo"
        );
    }

    private Ejemplares buscarEntidad(int codinv) {

        return ejemplaresRepo.findById(codinv)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El ejemplar no existe"
                ));
    }

    private int normalizarEstado(String estado) {

        if ("1".equals(estado)) {
            return 1;
        }
        if ("0".equals(estado)) {
            return 0;
        }

        throw new IllegalArgumentException(
                "El estado debe ser 1 (activo) o 0 (baja)"
        );
    }

    private EjemplarResponseDTO aResponseDTO(Ejemplares ejemplar) {

        return EjemplarResponseDTO.builder()
                .codinv(ejemplar.getCodinv())
                .disponible(ejemplar.getDisponible())
                .estado(ejemplar.getEstado())
                .build();
    }
}
