package proy.example.taller1.controller;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import proy.example.taller1.model.Personas;
import proy.example.taller1.model.Rolusu;
import proy.example.taller1.model.Roles;
import proy.example.taller1.model.Usuarios;
import proy.example.taller1.model.dto.AuthResponseDTO;
import proy.example.taller1.model.dto.LoginRequestDTO;
import proy.example.taller1.model.dto.MeResponseDTO;
import proy.example.taller1.model.dto.RegisterRequestDTO;
import proy.example.taller1.repository.PersonasRepo;
import proy.example.taller1.repository.RolusuRepo;
import proy.example.taller1.repository.RolesRepo;
import proy.example.taller1.repository.UsuariosRepo;
import proy.example.taller1.security.jwt.JwtUtils;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UsuariosRepo usuarioRepo;

    @Autowired
    private PersonasRepo personasRepo;

    @Autowired
    private RolusuRepo rolusuRepo;

    @Autowired
    private RolesRepo rolesRepo;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public ResponseEntity<AuthResponseDTO> login(
            @Valid @RequestBody LoginRequestDTO loginDTO) {

        try {
            Authentication authentication =
                    authenticationManager.authenticate(
                            new UsernamePasswordAuthenticationToken(
                                    loginDTO.getUsername(),
                                    loginDTO.getPassword()
                            )
                    );

            String token = jwtUtils.generateToken(authentication.getName());
            Usuarios usuario = usuarioRepo.findByLogin(authentication.getName())
                    .orElseThrow(() -> new RuntimeException(
                            "Usuario no encontrado en la base de datos"));
            Personas persona = personasRepo.buscarPorCodperNativo(usuario.getCodper());

            String nombreCompleto = "";
            if (persona != null) {
                nombreCompleto = persona.getNombre()
                        + " " + persona.getAp()
                        + (persona.getAm() != null ? " " + persona.getAm() : "");
            }

            Integer ci = personasRepo.buscarCedulaPorCodper(usuario.getCodper());
            String cedula = ci == null ? "" : ci.toString();
            String fechaActual = LocalDate.now()
                    .format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

            AuthResponseDTO response = AuthResponseDTO.builder()
                    .fecha(fechaActual)
                    .cedula(cedula)
                    .user(nombreCompleto.trim())
                    .token(token)
                    .username(authentication.getName())
                    .mensaje("Inicio de sesión exitoso.")
                    .build();

            return ResponseEntity.ok(response);
        } catch (BadCredentialsException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }

    @GetMapping("/me")
    public ResponseEntity<MeResponseDTO> me(Authentication authentication) {
        String username = authentication.getName();
        Usuarios usuario = usuarioRepo.findByLogin(username)
                .orElseThrow(() -> new RuntimeException(
                        "Usuario no encontrado en la base de datos"));
        Personas persona = personasRepo.buscarPorCodperNativo(usuario.getCodper());

        String nombreCompleto = "";
        if (persona != null) {
            nombreCompleto = persona.getNombre()
                    + " " + persona.getAp()
                    + (persona.getAm() != null ? " " + persona.getAm() : "");
        }

        Integer ci = personasRepo.buscarCedulaPorCodper(usuario.getCodper());
        String cedula = ci == null ? "" : ci.toString();
        String fechaActual = LocalDate.now()
                .format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));

        MeResponseDTO response = MeResponseDTO.builder()
                .fecha(fechaActual)
                .cedula(cedula)
                .user(nombreCompleto.trim())
                .username(username)
                .build();

        return ResponseEntity.ok(response);
    }

    @GetMapping("/roles")
    public ResponseEntity<List<String>> roles(Authentication authentication) {
        List<String> roles = rolusuRepo.buscarNombresRolesPorLogin(authentication.getName());
        return ResponseEntity.ok(roles == null ? List.of() : roles);
    }

    @Transactional
    @PostMapping("/register")
    public ResponseEntity<AuthResponseDTO> register(
            @Valid @RequestBody RegisterRequestDTO registerDTO) {

        if (usuarioRepo.existsByLogin(registerDTO.getUsername())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
        if (registerDTO.getRol() == null) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }

        Roles rol = rolesRepo.findByNombreAndEstado(registerDTO.getRol().name(), 1)
                .orElseThrow(() -> new RuntimeException(
                        "El rol seleccionado no existe o está inactivo"));

        Personas nuevaPersona = Personas.builder()
                .nombre(registerDTO.getNombreCompleto())
                .genero("F")
                .estado(1)
                .tipoper("P")
                .foto("default.jpg\t")
                .build();
        personasRepo.save(nuevaPersona);

        Usuarios nuevoUsuario = Usuarios.builder()
                .login(registerDTO.getUsername())
                .passwd(passwordEncoder.encode(registerDTO.getPassword()))
                .estado(1)
                .codper(nuevaPersona.getCodper())
                .build();
        usuarioRepo.save(nuevoUsuario);

        Rolusu nuevoRol = Rolusu.builder()
                .codr(rol.getCodr())
                .login(nuevoUsuario.getLogin())
                .build();
        rolusuRepo.save(nuevoRol);

        String token = jwtUtils.generateToken(nuevoUsuario.getLogin());
        String fechaActual = LocalDate.now()
                .format(DateTimeFormatter.ofPattern("yyyy-MM-dd"));
        AuthResponseDTO response = AuthResponseDTO.builder()
                .fecha(fechaActual)
                .cedula("")
                .user(nuevaPersona.getNombre())
                .token(token)
                .username(nuevoUsuario.getLogin())
                .mensaje("Usuario registrado correctamente.")
                .build();

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
}
