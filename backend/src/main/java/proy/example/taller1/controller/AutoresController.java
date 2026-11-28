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
import proy.example.taller1.model.dto.AutorEdicionDTO;
import proy.example.taller1.model.dto.AutorRequestDTO;
import proy.example.taller1.model.dto.AutorResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.AutoresService;

@RestController
@RequestMapping("/api/autores")
@RequiredArgsConstructor
public class AutoresController {

    private final AutoresService autoresService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<AutorResponseDTO>> listar(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                autoresService.buscar(nombre, estado, page, size)
        );
    }

    @GetMapping("/opciones")
    public ResponseEntity<List<AutorResponseDTO>> listarOpciones() {

        return ResponseEntity.ok(autoresService.listarOpciones());
    }

    @GetMapping("/{coda}")
    public ResponseEntity<AutorEdicionDTO> obtener(
            @PathVariable int coda) {

        return ResponseEntity.ok(autoresService.obtener(coda));
    }

    @PostMapping
    public ResponseEntity<AutorResponseDTO> crear(
            @Valid @RequestBody AutorRequestDTO dto) {

        AutorResponseDTO autor = autoresService.crear(dto);

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{coda}")
                .buildAndExpand(autor.getCoda())
                .toUri();

        return ResponseEntity.created(ubicacion).body(autor);
    }

    @PutMapping("/{coda}")
    public ResponseEntity<AutorEdicionDTO> modificar(
            @PathVariable int coda,
            @Valid @RequestBody AutorRequestDTO dto) {

        return ResponseEntity.ok(
                autoresService.modificar(coda, dto)
        );
    }

    @PutMapping("/{coda}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int coda) {

        autoresService.darDeBaja(coda);

        return ResponseEntity.ok(
                "Autor dado de baja correctamente"
        );
    }

    @PutMapping("/{coda}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int coda) {

        autoresService.habilitar(coda);

        return ResponseEntity.ok(
                "Autor habilitado correctamente"
        );
    }
}
