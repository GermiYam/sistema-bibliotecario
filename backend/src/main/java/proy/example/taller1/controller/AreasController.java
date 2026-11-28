package proy.example.taller1.controller;

import java.net.URI;
import java.util.List;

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
import proy.example.taller1.model.dto.AreaNombreDTO;
import proy.example.taller1.model.dto.AreaRequestDTO;
import proy.example.taller1.model.dto.AreaResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.AreasService;

@RestController
@RequestMapping("/api/areas")
@RequiredArgsConstructor
public class AreasController {

    private final AreasService areasService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<AreaResponseDTO>> listar(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                areasService.buscar(nombre, estado, page, size)
        );
    }

    @GetMapping("/opciones")
    public ResponseEntity<List<AreaResponseDTO>> opciones() {

        return ResponseEntity.ok(areasService.listarOpciones());
    }

    @GetMapping("/{coda}")
    public ResponseEntity<AreaNombreDTO> obtener(
            @PathVariable int coda) {

        return ResponseEntity.ok(areasService.obtener(coda));
    }

    @PostMapping
    public ResponseEntity<AreaResponseDTO> crear(
            @Valid @RequestBody AreaRequestDTO dto) {

        AreaResponseDTO area = areasService.crear(dto);

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{coda}")
                .buildAndExpand(area.getCoda())
                .toUri();

        return ResponseEntity.created(ubicacion).body(area);
    }

    @PutMapping("/{coda}")
    public ResponseEntity<AreaNombreDTO> modificar(
            @PathVariable int coda,
            @Valid @RequestBody AreaRequestDTO dto) {

        return ResponseEntity.ok(
                areasService.modificar(coda, dto)
        );
    }

    @PutMapping("/{coda}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int coda) {

        areasService.darDeBaja(coda);

        return ResponseEntity.ok(
                "Área dada de baja correctamente"
        );
    }

    @PutMapping("/{coda}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int coda) {

        areasService.habilitar(coda);

        return ResponseEntity.ok(
                "Área habilitada correctamente"
        );
    }
}
