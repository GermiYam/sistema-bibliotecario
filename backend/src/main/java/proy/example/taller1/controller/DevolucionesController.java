package proy.example.taller1.controller;

import java.time.LocalDate;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.DevolucionCrearDTO;
import proy.example.taller1.model.dto.DevolucionCreadaDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.PrestamoDetalleDTO;
import proy.example.taller1.model.dto.PrestamoResumenDTO;
import proy.example.taller1.service.DevolucionesService;

@RestController
@RequestMapping("/api/devoluciones")
@RequiredArgsConstructor
public class DevolucionesController {

    private final DevolucionesService devolucionesService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<PrestamoResumenDTO>> listar(
            @RequestParam(required = false) LocalDate fechaInicio,
            @RequestParam(required = false) LocalDate fechaFin,
            @RequestParam(defaultValue = "") String estudiante,
            @RequestParam(required = false) Integer codp,
            @RequestParam(defaultValue = "PRESTADOS") String clasificacion,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {

        return ResponseEntity.ok(devolucionesService.listar(
                fechaInicio,
                fechaFin,
                estudiante,
                codp,
                clasificacion,
                page,
                size
        ));
    }

    @GetMapping("/{codp}/detalle")
    public ResponseEntity<PageResponseDTO<PrestamoDetalleDTO>> detalle(
            @PathVariable int codp,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                devolucionesService.detalle(codp, page, size)
        );
    }

    @PostMapping
    public ResponseEntity<DevolucionCreadaDTO> guardar(
            @Valid @RequestBody DevolucionCrearDTO dto,
            @AuthenticationPrincipal UserDetails usuario) {

        int codd = devolucionesService.guardar(
                dto,
                usuario == null ? null : usuario.getUsername()
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new DevolucionCreadaDTO(codd));
    }
}
