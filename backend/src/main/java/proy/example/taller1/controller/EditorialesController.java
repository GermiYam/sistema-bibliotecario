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
import proy.example.taller1.model.dto.EditorialNombreDTO;
import proy.example.taller1.model.dto.EditorialRequestDTO;
import proy.example.taller1.model.dto.EditorialResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.EditorialesService;

@RestController
@RequestMapping("/api/editoriales")
@RequiredArgsConstructor
public class EditorialesController {

    private final EditorialesService editorialesService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<EditorialResponseDTO>> listar(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                editorialesService.buscar(nombre, estado, page, size)
        );
    }

    @GetMapping("/opciones")
    public ResponseEntity<List<EditorialResponseDTO>> opciones() {

        return ResponseEntity.ok(editorialesService.listarOpciones());
    }

    @GetMapping("/{code}")
    public ResponseEntity<EditorialNombreDTO> obtener(
            @PathVariable int code) {

        return ResponseEntity.ok(editorialesService.obtener(code));
    }

    @PostMapping
    public ResponseEntity<EditorialResponseDTO> crear(
            @Valid @RequestBody EditorialRequestDTO dto) {

        EditorialResponseDTO editorial =
                editorialesService.crear(dto);

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{code}")
                .buildAndExpand(editorial.getCode())
                .toUri();

        return ResponseEntity.created(ubicacion).body(editorial);
    }

    @PutMapping("/{code}")
    public ResponseEntity<EditorialNombreDTO> modificar(
            @PathVariable int code,
            @Valid @RequestBody EditorialRequestDTO dto) {

        return ResponseEntity.ok(
                editorialesService.modificar(code, dto)
        );
    }

    @PutMapping("/{code}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int code) {

        editorialesService.darDeBaja(code);

        return ResponseEntity.ok(
                "Editorial dada de baja correctamente"
        );
    }

    @PutMapping("/{code}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int code) {

        editorialesService.habilitar(code);

        return ResponseEntity.ok(
                "Editorial habilitada correctamente"
        );
    }
}
