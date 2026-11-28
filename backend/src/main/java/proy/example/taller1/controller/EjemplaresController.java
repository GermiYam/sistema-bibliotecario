package proy.example.taller1.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.EjemplarCodigoDTO;
import proy.example.taller1.model.dto.EjemplarCrearDTO;
import proy.example.taller1.model.dto.EjemplarResponseDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.EjemplaresService;

@RestController
@RequestMapping("/api/ejemplares")
@RequiredArgsConstructor
public class EjemplaresController {

    private final EjemplaresService ejemplaresService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<EjemplarResponseDTO>> listar(
            @RequestParam int codt,
            @RequestParam(defaultValue = "1") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                ejemplaresService.listar(codt, estado, page, size)
        );
    }

    @PostMapping
    public ResponseEntity<String> crear(
            @RequestParam int codt,
            @Valid @RequestBody EjemplarCrearDTO dto,
            @AuthenticationPrincipal UserDetails usuario) {

        ejemplaresService.crear(
                codt,
                dto.getCodinv(),
                usuario == null ? null : usuario.getUsername()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body("Ejemplar registrado correctamente");
    }

    @PutMapping("/{codinv}/codigo")
    public ResponseEntity<String> modificarCodigo(
            @PathVariable int codinv,
            @Valid @RequestBody EjemplarCodigoDTO dto) {

        ejemplaresService.modificarCodigo(codinv, dto.getCodinvNuevo());

        return ResponseEntity.ok("Número de inventario actualizado correctamente");
    }

    @PutMapping("/{codinv}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int codinv,
            @AuthenticationPrincipal UserDetails usuario) {

        ejemplaresService.darDeBaja(
                codinv,
                usuario == null ? null : usuario.getUsername()
        );

        return ResponseEntity.ok("Ejemplar dado de baja correctamente");
    }

    @PutMapping("/{codinv}/habilitar")
    public ResponseEntity<String> habilitar(@PathVariable int codinv) {

        ejemplaresService.habilitar(codinv);

        return ResponseEntity.ok("Ejemplar habilitado correctamente");
    }
}
