package proy.example.taller1.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.EjemplarPrestamoOpcionDTO;
import proy.example.taller1.model.dto.EstudiantePrestamoOpcionDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.PrestamoComprobanteDTO;
import proy.example.taller1.model.dto.PrestamoCrearDTO;
import proy.example.taller1.model.dto.PrestamoCreadoDTO;
import proy.example.taller1.model.dto.PrestamoDetalleDTO;
import proy.example.taller1.model.dto.PrestamoResumenDTO;
import proy.example.taller1.service.PrestamosService;

@RestController
@RequestMapping("/api/prestamos")
@RequiredArgsConstructor
public class PrestamosController {

    private final PrestamosService prestamosService;

    @GetMapping("/mios")
    public ResponseEntity<List<PrestamoResumenDTO>> listarMisPrestamos(
            @AuthenticationPrincipal UserDetails usuario) {

        return ResponseEntity.ok(
                prestamosService.listarPrestamosDelUsuario(usuario.getUsername())
        );
    }

    @GetMapping("/mios/{codp}")
    public ResponseEntity<List<PrestamoDetalleDTO>> detalleDeMiPrestamo(
            @PathVariable int codp,
            @AuthenticationPrincipal UserDetails usuario) {

        return ResponseEntity.ok(
                prestamosService.detalleDelUsuario(codp, usuario.getUsername())
        );
    }

    @GetMapping("/opciones/estudiantes")
    public ResponseEntity<List<EstudiantePrestamoOpcionDTO>> listarEstudiantes() {
        return ResponseEntity.ok(prestamosService.listarEstudiantesElegibles());
    }

    @GetMapping("/opciones/ejemplares")
    public ResponseEntity<List<EjemplarPrestamoOpcionDTO>> listarEjemplaresDisponibles() {
        return ResponseEntity.ok(prestamosService.listarEjemplaresDisponibles());
    }

    @PostMapping
    public ResponseEntity<PrestamoCreadoDTO> crear(
            @Valid @RequestBody PrestamoCrearDTO dto,
            @AuthenticationPrincipal UserDetails usuario) {

        int codp = prestamosService.crear(
                dto,
                usuario == null ? null : usuario.getUsername()
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new PrestamoCreadoDTO(codp));
    }

    @GetMapping
    public ResponseEntity<PageResponseDTO<PrestamoResumenDTO>> listar(
            @RequestParam(required = false) LocalDate fechaInicio,
            @RequestParam(required = false) LocalDate fechaFin,
            @RequestParam(defaultValue = "") String estudiante,
            @RequestParam(defaultValue = "1") String estado,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {

        return ResponseEntity.ok(prestamosService.listar(
                fechaInicio,
                fechaFin,
                estudiante,
                estado,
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
                prestamosService.detalle(codp, page, size)
        );
    }

    @GetMapping("/{codp}/comprobante")
    public ResponseEntity<PrestamoComprobanteDTO> comprobante(
            @PathVariable int codp) {

        return ResponseEntity.ok(prestamosService.comprobante(codp));
    }

    @PutMapping("/{codp}/baja")
    public ResponseEntity<String> darDeBaja(@PathVariable int codp) {

        prestamosService.darDeBaja(codp);
        return ResponseEntity.ok("Préstamo dado de baja correctamente");
    }
}
