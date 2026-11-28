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
import proy.example.taller1.model.dto.MenuAsignacionRolDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.RolAsignacionMenuDTO;
import proy.example.taller1.service.AsignacionMenusRolService;

@RestController
@RequestMapping("/api/asignacion-menus")
@RequiredArgsConstructor
public class AsignacionMenusRolController {

    private final AsignacionMenusRolService service;

    @GetMapping("/roles")
    public ResponseEntity<PageResponseDTO<RolAsignacionMenuDTO>> listarRoles(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(service.listarRoles(nombre, page, size));
    }

    @GetMapping("/roles/{codr}/menus")
    public ResponseEntity<PageResponseDTO<MenuAsignacionRolDTO>> listarMenus(
            @PathVariable int codr,
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String asignacion,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(service.listarMenus(
                codr, nombre, asignacion, page, size
        ));
    }

    @PutMapping("/roles/{codr}/menus/{codm}")
    public ResponseEntity<Void> asignar(
            @PathVariable int codr,
            @PathVariable int codm) {

        service.asignar(codr, codm);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/roles/{codr}/menus/{codm}")
    public ResponseEntity<Void> quitar(
            @PathVariable int codr,
            @PathVariable int codm) {

        service.quitar(codr, codm);
        return ResponseEntity.noContent().build();
    }
}
