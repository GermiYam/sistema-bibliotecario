package proy.example.taller1.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import proy.example.taller1.model.Personas;
import proy.example.taller1.model.dto.PersonaGestionDTO;
import proy.example.taller1.model.dto.PersonasPageResponseDTO;
import proy.example.taller1.repository.PersonasRepo;
import proy.example.taller1.specification.PersonasSpecification;

import proy.example.taller1.model.Telefonos;
import proy.example.taller1.model.dto.PersonaDetalleDTO;
import proy.example.taller1.repository.TelefonosRepo;
import proy.example.taller1.repository.DatosRepo;
import proy.example.taller1.repository.UsuariosRepo;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.web.multipart.MultipartFile;
import proy.example.taller1.model.dto.PersonaCrearDTO;

import java.io.IOException;
import proy.example.taller1.service.FotoService;

import proy.example.taller1.model.Datos;
import proy.example.taller1.model.Usuarios;


@Service
public class PersonasService {

    private final PersonasRepo personasRepo;
    private final TelefonosRepo telefonosRepo;
    private final DatosRepo datosRepo;
    private final FotoService fotoService;
    private final UsuariosRepo usuariosRepo;

    public PersonasService(
            PersonasRepo personasRepo,
            TelefonosRepo telefonosRepo,
            DatosRepo datosRepo,
            FotoService fotoService,
            UsuariosRepo usuariosRepo) {

        this.personasRepo = personasRepo;
        this.telefonosRepo = telefonosRepo;
        this.datosRepo = datosRepo;
        this.fotoService = fotoService;
        this.usuariosRepo = usuariosRepo;
    }

    public PersonasPageResponseDTO buscarPersonas(
            String nombre,
            String tipoper,
            String estado,
            int pagina,
            int tamano) {

        if (pagina < 0) {
            pagina = 0;
        }

        if (tamano <= 0 || tamano > 15) {
            tamano = 15;
        }

        String tipoNormalizado = tipoper == null
                ? "TODOS"
                : tipoper.trim().toUpperCase();

        if (!tipoNormalizado.equals("TODOS")
                && !tipoNormalizado.equals("A")
                && !tipoNormalizado.equals("P")) {

            throw new IllegalArgumentException(
                    "El tipo de persona debe ser A, P o TODOS");
        }

        String estadoNormalizado = estado == null
                ? "TODOS"
                : estado.trim().toUpperCase();

        if (!estadoNormalizado.equals("TODOS")
                && !estadoNormalizado.equals("0")
                && !estadoNormalizado.equals("1")) {

            throw new IllegalArgumentException(
                    "El estado debe ser 0, 1 o TODOS");
        }

        var specification = PersonasSpecification.conFiltros(
                nombre,
                tipoNormalizado,
                estadoNormalizado
        );

        Pageable pageable = PageRequest.of(
                pagina,
                tamano,
                Sort.by(
                        Sort.Direction.ASC,
                        "codper"
                )
        );

        Page<Personas> paginaPersonas =
                personasRepo.findAll(
                        specification,
                        pageable
                );

        List<Integer> codpers = paginaPersonas
                .getContent()
                .stream()
                .map(Personas::getCodper)
                .toList();

        Set<Integer> codpersConUsuario = new HashSet<>();

        if (!codpers.isEmpty()) {

            codpersConUsuario.addAll(
                    personasRepo.buscarCodpersConUsuario(codpers)
            );
        }

        List<PersonaGestionDTO> contenido =
                paginaPersonas.getContent()
                        .stream()
                        .map(persona -> {

                            int tieneUsuario =
                                    codpersConUsuario.contains(
                                            persona.getCodper()
                                    )
                                    ? 1
                                    : 0;

                            return new PersonaGestionDTO(
                                    persona.getCodper(),
                                    persona.getNombre(),
                                    persona.getAp(),
                                    persona.getAm(),
                                    persona.getEstado(),
                                    persona.getFoto(),
                                    tieneUsuario
                            );
                        })
                        .toList();

        return new PersonasPageResponseDTO(
                contenido,
                paginaPersonas.getTotalElements(),
                paginaPersonas.getTotalPages(),
                paginaPersonas.getNumber()
        );
    }
    
        
    public PersonaDetalleDTO obtenerDetallePersona(int codper) {

        Personas persona = personasRepo.findById(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no existe"));

        Integer cedula =
                personasRepo.buscarCedulaPorCodper(codper);

        List<Telefonos> telefonos =
                telefonosRepo.findByCodper(codper);

        List<String> numerosTelefonos =
                telefonos.stream()
                        .map(Telefonos::getNumero)
                        .toList();

        String login =
                usuariosRepo.findByCodper(codper)
                        .map(Usuarios::getLogin)
                        .orElse(null);

        return new PersonaDetalleDTO(
                persona.getCodper(),
                persona.getNombre(),
                persona.getAp(),
                persona.getAm(),
                persona.getGenero(),
                persona.getTipoper(),
                persona.getEstado(),
                persona.getFoto(),
                cedula,
                numerosTelefonos,
                login
        );
    }
    
    private void validarDatosPersona(PersonaCrearDTO dto) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos de la persona son obligatorios");
        }

        if (dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre es obligatorio");
        }

        if (dto.getGenero() == null
                || dto.getGenero().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El género es obligatorio");
        }

        if (dto.getTipoper() == null
                || dto.getTipoper().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El tipo de persona es obligatorio");
        }

        validarGenero(dto.getGenero());
        validarTipoPersona(dto.getTipoper());
        validarCedula(dto.getCedula());
        validarTelefonos(dto.getTelefonos());
    }
    
    private void validarDatosPersonaModificacion(
            PersonaCrearDTO dto) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos de la persona son obligatorios");
        }

        if (dto.getNombre() == null
                || dto.getNombre().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre es obligatorio");
        }

        if (dto.getGenero() == null
                || dto.getGenero().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El género es obligatorio");
        }

        if (dto.getTipoper() == null
                || dto.getTipoper().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El tipo de persona es obligatorio");
        }

        validarGenero(dto.getGenero());
        validarTipoPersona(dto.getTipoper());
        validarCedulaModificacion(dto.getCedula());
        validarTelefonos(dto.getTelefonos());
    }
    
    private void validarCedulaModificacion(Integer cedula) {

        if (cedula == null) {
            return;
        }

        if (cedula <= 0) {
            throw new IllegalArgumentException(
                    "La cédula debe ser un número positivo");
        }
    }


    private void validarGenero(String genero) {

        String valor = genero.trim().toUpperCase();

        if (!valor.equals("M")
                && !valor.equals("F")) {

            throw new IllegalArgumentException(
                    "El género debe ser M o F");
        }
    }

    private void validarTipoPersona(String tipoper) {

        String valor = tipoper.trim().toUpperCase();

        if (!valor.equals("A")
                && !valor.equals("P")) {

            throw new IllegalArgumentException(
                    "El tipo de persona debe ser A o P");
        }
    }

    private void validarCedula(Integer cedula) {

        if (cedula == null) {
            return;
        }

        if (cedula <= 0) {
            throw new IllegalArgumentException(
                    "La cédula debe ser un número positivo");
        }

        if (datosRepo.existsByCi(cedula)) {
            throw new IllegalArgumentException(
                    "La cédula ya está registrada");
        }
    }

    private void validarTelefonos(List<String> telefonos) {

        if (telefonos == null || telefonos.isEmpty()) {
            return;
        }

        Set<String> numerosUnicos = new HashSet<>();

        for (String telefono : telefonos) {

            if (telefono == null
                    || telefono.trim().isEmpty()) {

                throw new IllegalArgumentException(
                        "No puede existir un teléfono vacío");
            }

            String numero = telefono.trim();

            if (numero.length() > 20) {

                throw new IllegalArgumentException(
                        "El número de teléfono no puede superar los 20 caracteres");
            }

            if (!numero.matches("\\d+")) {

                throw new IllegalArgumentException(
                        "El número de teléfono solo puede contener números");
            }

            if (!numerosUnicos.add(numero)) {

                throw new IllegalArgumentException(
                        "No se permiten teléfonos repetidos");
            }
        }
    }
    
    private String normalizarTexto(String texto) {

        if (texto == null || texto.trim().isEmpty()) {
            return null;
        }

        String limpio = texto.trim().toLowerCase();

        return Character.toUpperCase(limpio.charAt(0))
                + limpio.substring(1);
    }
    
    @Transactional
    public PersonaDetalleDTO crearPersona(
            PersonaCrearDTO dto,
            MultipartFile foto) {

        validarDatosPersona(dto);

        String nombreFoto = "default.jpg";
        Integer codper = null;

        try {

            Personas persona = new Personas();

            persona.setNombre(dto.getNombre().trim());

            persona.setAp(
                    dto.getAp() == null ? null : dto.getAp().trim()
            );

            persona.setAm(
                    dto.getAm() == null ? null : dto.getAm().trim()
            );

            persona.setGenero(
                    dto.getGenero().trim().toUpperCase()
            );

            persona.setTipoper(
                    dto.getTipoper().trim().toUpperCase()
            );

            persona.setEstado(1);

            persona.setFoto(nombreFoto);

            persona = personasRepo.save(persona);

            codper = persona.getCodper();

            if (foto != null && !foto.isEmpty()) {

                nombreFoto =
                        fotoService.guardarFoto(foto, codper);

                persona.setFoto(nombreFoto);

                personasRepo.save(persona);
            }

            if (dto.getCedula() != null) {

                Datos datos = new Datos();

                datos.setCi(dto.getCedula());
                datos.setCodper(codper);

                datosRepo.save(datos);
            }

            if (dto.getTelefonos() != null) {

                for (String numero : dto.getTelefonos()) {

                    Telefonos telefono = new Telefonos();

                    telefono.setCodper(codper);
                    telefono.setNumero(numero.trim());

                    telefonosRepo.save(telefono);
                }
            }

            return obtenerDetallePersona(codper);

        } catch (IOException e) {

            throw new IllegalArgumentException(
                    "No se pudo guardar la fotografia"
            );

        } catch (RuntimeException e) {

            if (codper != null &&
                !nombreFoto.equalsIgnoreCase("default.jpg")) {

                try {
                    fotoService.eliminarFoto(
                            codper,
                            nombreFoto
                    );
                } catch (IOException errorFoto) {
                    //no reemplazamos el error original
                }
            }

            throw e;
        }
    }
    
    @Transactional
    public PersonaDetalleDTO modificarPersona(
            int codper,
            PersonaCrearDTO dto) {

        Personas persona = personasRepo.findById(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no existe"));

        validarDatosPersonaModificacion(dto);	

        Integer cedulaActual =
                personasRepo.buscarCedulaPorCodper(codper);

        if (dto.getCedula() != null
                && !dto.getCedula().equals(cedulaActual)) {

            Integer codperCedula =
                    personasRepo.buscarCodperPorCedula(dto.getCedula());

            if (codperCedula != null
                    && codperCedula.intValue() != codper) {

                throw new IllegalArgumentException(
                        "La cédula ya está registrada");
            }
        }

        persona.setNombre(dto.getNombre().trim());
        persona.setAp(
                dto.getAp() == null ? null : dto.getAp().trim());
        persona.setAm(
                dto.getAm() == null ? null : dto.getAm().trim());
        persona.setGenero(
                dto.getGenero().trim().toUpperCase());
        persona.setTipoper(
                dto.getTipoper().trim().toUpperCase());

        personasRepo.save(persona);

        if (cedulaActual != null) {

            if (dto.getCedula() == null
                    || !dto.getCedula().equals(cedulaActual)) {

                datosRepo.deleteById(cedulaActual);
            }
        }

        if (dto.getCedula() != null
                && !dto.getCedula().equals(cedulaActual)) {

            Datos datos = new Datos();
            datos.setCi(dto.getCedula());
            datos.setCodper(codper);

            datosRepo.save(datos);
        }

        telefonosRepo.deleteByCodper(codper);

        if (dto.getTelefonos() != null) {

            for (String numero : dto.getTelefonos()) {

                Telefonos telefono = new Telefonos();
                telefono.setCodper(codper);
                telefono.setNumero(numero.trim());

                telefonosRepo.save(telefono);
            }
        }

        return obtenerDetallePersona(codper);
    }
    
    @Transactional
    public void darDeBajaPersona(int codper) {

        Personas persona = personasRepo.findById(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no existe"));

        persona.setEstado(0);

        personasRepo.save(persona);
    }
    
    @Transactional
    public void habilitarPersona(int codper) {

        Personas persona = personasRepo.findById(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no existe"));

        persona.setEstado(1);

        personasRepo.save(persona);
    }
}