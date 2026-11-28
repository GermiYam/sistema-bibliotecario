package proy.example.taller1.controller;

import java.net.URI;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.RolNombreDTO;
import proy.example.taller1.model.dto.RolRequestDTO;
import proy.example.taller1.model.dto.RolResponseDTO;
import proy.example.taller1.service.RolesService;

@RestController
@RequestMapping("/api/roles")
@RequiredArgsConstructor
public class RolesController {

    private final RolesService rolesService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<RolResponseDTO>> listar(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                rolesService.buscar(nombre, estado, page, size)
        );
    }

    @GetMapping("/{codr}")
    public ResponseEntity<RolNombreDTO> obtener(
            @PathVariable int codr) {

        return ResponseEntity.ok(rolesService.obtener(codr));
    }

    @PostMapping
    public ResponseEntity<RolResponseDTO> crear(
            @Valid @RequestBody RolRequestDTO dto) {

        RolResponseDTO rol = rolesService.crear(dto);

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{codr}")
                .buildAndExpand(rol.getCodr())
                .toUri();

        return ResponseEntity.created(ubicacion).body(rol);
    }

    @PutMapping("/{codr}")
    public ResponseEntity<RolNombreDTO> modificar(
            @PathVariable int codr,
            @Valid @RequestBody RolRequestDTO dto) {

        return ResponseEntity.ok(
                rolesService.modificar(codr, dto)
        );
    }

    @PutMapping("/{codr}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int codr) {

        rolesService.darDeBaja(codr);

        return ResponseEntity.ok(
                "Rol dado de baja correctamente"
        );
    }

    @PutMapping("/{codr}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int codr) {

        rolesService.habilitar(codr);

        return ResponseEntity.ok(
                "Rol habilitado correctamente"
        );
    }
}
