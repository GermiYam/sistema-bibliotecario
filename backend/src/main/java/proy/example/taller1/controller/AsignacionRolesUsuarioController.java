package proy.example.taller1.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.RolAsignacionUsuarioDTO;
import proy.example.taller1.model.dto.UsuarioAsignacionRolDTO;
import proy.example.taller1.service.AsignacionRolesUsuarioService;

@RestController
@RequestMapping("/api/asignacion-roles")
@RequiredArgsConstructor
public class AsignacionRolesUsuarioController {

    private final AsignacionRolesUsuarioService service;

    @GetMapping("/usuarios")
    public ResponseEntity<PageResponseDTO<UsuarioAsignacionRolDTO>> listarUsuarios(
            @RequestParam(defaultValue = "") String login,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(service.listarUsuarios(login, page, size));
    }

    @GetMapping("/usuarios/{login}/roles")
    public ResponseEntity<PageResponseDTO<RolAsignacionUsuarioDTO>> listarRoles(
            @PathVariable String login,
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String asignacion,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(service.listarRoles(
                login, nombre, asignacion, page, size
        ));
    }

    @PutMapping("/usuarios/{login}/roles/{codr}")
    public ResponseEntity<Void> asignar(
            @PathVariable String login,
            @PathVariable int codr) {

        service.asignar(login, codr);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/usuarios/{login}/roles/{codr}")
    public ResponseEntity<Void> quitar(
            @PathVariable String login,
            @PathVariable int codr) {

        service.quitar(login, codr);
        return ResponseEntity.noContent().build();
    }
}
