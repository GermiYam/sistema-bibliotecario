package proy.example.taller1.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.Personas;
import proy.example.taller1.model.Usuarios;
import proy.example.taller1.model.dto.AsignarUsuarioDTO;
import proy.example.taller1.model.dto.ModificarPasswordUsuarioDTO;
import proy.example.taller1.repository.PersonasRepo;
import proy.example.taller1.repository.UsuariosRepo;

@Service
@RequiredArgsConstructor
public class UsuariosService {

    private final UsuariosRepo usuarioRepo;
    private final PersonasRepo personasRepo;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public void asignarUsuario(
            int codper,
            AsignarUsuarioDTO dto) {

        Personas persona = personasRepo.findById(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no existe"));

        validarDatosAsignarUsuario(dto);

        if (usuarioRepo.existsByCodper(codper)) {
            throw new IllegalArgumentException(
                    "La persona ya tiene un usuario");
        }

        String login = dto.getLogin().trim();

        if (usuarioRepo.existsByLogin(login)) {
            throw new IllegalArgumentException(
                    "El nombre de usuario ya está registrado");
        }

        Usuarios usuario = Usuarios.builder()
                .login(login)
                .passwd(passwordEncoder.encode(dto.getPassword()))
                .estado(1)
                .codper(persona.getCodper())
                .build();

        usuarioRepo.save(usuario);
    }

    private void validarDatosAsignarUsuario(
            AsignarUsuarioDTO dto) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos del usuario son obligatorios");
        }

        if (dto.getLogin() == null
                || dto.getLogin().trim().isEmpty()) {

            throw new IllegalArgumentException(
                    "El nombre de usuario es obligatorio");
        }

        if (dto.getLogin().trim().length() > 15) {

            throw new IllegalArgumentException(
                    "El nombre de usuario no puede superar los 15 caracteres");
        }

        if (dto.getPassword() == null
                || dto.getPassword().isEmpty()) {

            throw new IllegalArgumentException(
                    "La contraseña es obligatoria");
        }

        if (dto.getPassword().length() > 200) {

            throw new IllegalArgumentException(
                    "La contraseña no puede superar los 200 caracteres");
        }
    }
    
    @Transactional
    public void modificarPassword(
            int codper,
            ModificarPasswordUsuarioDTO dto) {

        personasRepo.findById(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no existe"));

        validarPassword(dto);

        Usuarios usuario = usuarioRepo.findByCodper(codper)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "La persona no tiene usuario"));

        usuario.setPasswd(
                passwordEncoder.encode(dto.getPassword())
        );

        usuarioRepo.save(usuario);
    }
    
    private void validarPassword(
            ModificarPasswordUsuarioDTO dto) {

        if (dto == null) {
            throw new IllegalArgumentException(
                    "Los datos de la contraseña son obligatorios");
        }

        if (dto.getPassword() == null
                || dto.getPassword().isEmpty()) {

            throw new IllegalArgumentException(
                    "La contraseña es obligatoria");
        }

        if (dto.getPassword().length() > 200) {

            throw new IllegalArgumentException(
                    "La contraseña no puede superar los 200 caracteres");
        }
    }
}