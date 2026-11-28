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
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.TipoEdicionDTO;
import proy.example.taller1.model.dto.TipoRequestDTO;
import proy.example.taller1.model.dto.TipoResponseDTO;
import proy.example.taller1.service.TiposService;

@RestController
@RequestMapping("/api/tipos")
@RequiredArgsConstructor
public class TiposController {

    private final TiposService tiposService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<TipoResponseDTO>> listar(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                tiposService.buscar(nombre, estado, page, size)
        );
    }

    @GetMapping("/opciones")
    public ResponseEntity<List<TipoResponseDTO>> opciones() {

        return ResponseEntity.ok(tiposService.listarOpciones());
    }

    @GetMapping("/{codtipo}")
    public ResponseEntity<TipoEdicionDTO> obtener(
            @PathVariable int codtipo) {

        return ResponseEntity.ok(tiposService.obtener(codtipo));
    }

    @PostMapping
    public ResponseEntity<TipoResponseDTO> crear(
            @Valid @RequestBody TipoRequestDTO dto) {

        TipoResponseDTO tipo = tiposService.crear(dto);

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{codtipo}")
                .buildAndExpand(tipo.getCodtipo())
                .toUri();

        return ResponseEntity.created(ubicacion).body(tipo);
    }

    @PutMapping("/{codtipo}")
    public ResponseEntity<TipoEdicionDTO> modificar(
            @PathVariable int codtipo,
            @Valid @RequestBody TipoRequestDTO dto) {

        return ResponseEntity.ok(
                tiposService.modificar(codtipo, dto)
        );
    }

    @PutMapping("/{codtipo}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int codtipo) {

        tiposService.darDeBaja(codtipo);

        return ResponseEntity.ok(
                "Tipo dado de baja correctamente"
        );
    }

    @PutMapping("/{codtipo}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int codtipo) {

        tiposService.habilitar(codtipo);

        return ResponseEntity.ok(
                "Tipo habilitado correctamente"
        );
    }
}
