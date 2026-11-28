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
import proy.example.taller1.model.dto.MenuGestionNombreDTO;
import proy.example.taller1.model.dto.MenuGestionRequestDTO;
import proy.example.taller1.model.dto.MenuGestionResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.MenusService;

@RestController
@RequestMapping("/api/menus")
@RequiredArgsConstructor
public class MenusController {

    private final MenusService menusService;

    @GetMapping("/gestion")
    public ResponseEntity<PageResponseDTO<MenuGestionResponseDTO>> listar(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                menusService.buscar(nombre, estado, page, size)
        );
    }

    @GetMapping("/{codm}")
    public ResponseEntity<MenuGestionNombreDTO> obtener(
            @PathVariable int codm) {

        return ResponseEntity.ok(menusService.obtener(codm));
    }

    @PostMapping
    public ResponseEntity<MenuGestionResponseDTO> crear(
            @Valid @RequestBody MenuGestionRequestDTO dto) {

        MenuGestionResponseDTO menu = menusService.crear(dto);

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{codm}")
                .buildAndExpand(menu.getCodm())
                .toUri();

        return ResponseEntity.created(ubicacion).body(menu);
    }

    @PutMapping("/{codm}")
    public ResponseEntity<MenuGestionNombreDTO> modificar(
            @PathVariable int codm,
            @Valid @RequestBody MenuGestionRequestDTO dto) {

        return ResponseEntity.ok(
                menusService.modificar(codm, dto)
        );
    }

    @PutMapping("/{codm}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int codm) {

        menusService.darDeBaja(codm);

        return ResponseEntity.ok(
                "Menú dado de baja correctamente"
        );
    }

    @PutMapping("/{codm}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int codm) {

        menusService.habilitar(codm);

        return ResponseEntity.ok(
                "Menú habilitado correctamente"
        );
    }
}
