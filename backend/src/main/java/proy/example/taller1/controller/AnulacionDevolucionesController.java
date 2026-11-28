package proy.example.taller1.controller;

import java.time.LocalDate;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.AnulacionDevolucionDetalleDTO;
import proy.example.taller1.model.dto.AnulacionDevolucionResumenDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.AnulacionDevolucionesService;

@RestController
@RequestMapping("/api/anulacion-devoluciones")
@RequiredArgsConstructor
public class AnulacionDevolucionesController {

    private final AnulacionDevolucionesService anulacionDevolucionesService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<AnulacionDevolucionResumenDTO>> listar(
            @RequestParam(required = false) LocalDate fechaInicio,
            @RequestParam(required = false) LocalDate fechaFin,
            @RequestParam(defaultValue = "") String estudiante,
            @RequestParam(defaultValue = "ACTIVOS") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {

        return ResponseEntity.ok(anulacionDevolucionesService.listar(
                fechaInicio,
                fechaFin,
                estudiante,
                estado,
                page,
                size
        ));
    }

    @GetMapping("/{codd}/detalle")
    public ResponseEntity<PageResponseDTO<AnulacionDevolucionDetalleDTO>> detalle(
            @PathVariable int codd,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                anulacionDevolucionesService.detalle(codd, page, size)
        );
    }

    @PutMapping("/{codd}/anular")
    public ResponseEntity<String> anular(@PathVariable int codd) {
        anulacionDevolucionesService.anular(codd);
        return ResponseEntity.ok("Devolución anulada correctamente");
    }
}
