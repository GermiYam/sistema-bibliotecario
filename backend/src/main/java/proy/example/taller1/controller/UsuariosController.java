package proy.example.taller1.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.AsignarUsuarioDTO;
import proy.example.taller1.service.UsuariosService;

import org.springframework.web.bind.annotation.PutMapping;
import proy.example.taller1.model.dto.ModificarPasswordUsuarioDTO;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class UsuariosController {

    private final UsuariosService usuariosService;

    @PostMapping("/personas/{codper}/usuario")
    public ResponseEntity<?> asignarUsuario(
            @PathVariable int codper,
            @RequestBody AsignarUsuarioDTO dto) {

        try {

            usuariosService.asignarUsuario(codper, dto);

            return ResponseEntity
                    .status(HttpStatus.CREATED)
                    .body("Usuario asignado correctamente");

        } catch (IllegalArgumentException e) {

            if (e.getMessage().equals("La persona no existe")) {
                return ResponseEntity
                        .status(HttpStatus.NOT_FOUND)
                        .body(e.getMessage());
            }

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());
        }
    }
    
    @PutMapping("/personas/{codper}/usuario/password")
    public ResponseEntity<?> modificarPassword(
            @PathVariable int codper,
            @RequestBody ModificarPasswordUsuarioDTO dto) {

        try {

            usuariosService.modificarPassword(codper, dto);

            return ResponseEntity.ok(
                    "Contraseña modificada correctamente");

        } catch (IllegalArgumentException e) {

            if (e.getMessage().equals("La persona no existe")) {
                return ResponseEntity
                        .status(HttpStatus.NOT_FOUND)
                        .body(e.getMessage());
            }

            return ResponseEntity
                    .badRequest()
                    .body(e.getMessage());
        }
    }
}