package proy.example.taller1.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.MenuAsignacionProcesoDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.ProcesoAsignacionMenuDTO;
import proy.example.taller1.service.AsignacionProcesosService;

@RestController
@RequestMapping("/api/asignacion-procesos")
@RequiredArgsConstructor
public class AsignacionProcesosController {

    private final AsignacionProcesosService asignacionProcesosService;

    @GetMapping("/menus")
    public ResponseEntity<PageResponseDTO<MenuAsignacionProcesoDTO>> listarMenus(
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(
                asignacionProcesosService.listarMenus(nombre, page, size)
        );
    }

    @GetMapping("/menus/{codm}/procesos")
    public ResponseEntity<PageResponseDTO<ProcesoAsignacionMenuDTO>> listarProcesos(
            @PathVariable int codm,
            @RequestParam(defaultValue = "") String nombre,
            @RequestParam(defaultValue = "TODOS") String asignacion,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(asignacionProcesosService.listarProcesos(
                codm,
                nombre,
                asignacion,
                page,
                size
        ));
    }

    @PutMapping("/menus/{codm}/procesos/{codp}")
    public ResponseEntity<Void> asignar(
            @PathVariable int codm,
            @PathVariable int codp) {

        asignacionProcesosService.asignar(codm, codp);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/menus/{codm}/procesos/{codp}")
    public ResponseEntity<Void> quitar(
            @PathVariable int codm,
            @PathVariable int codp) {

        asignacionProcesosService.quitar(codm, codp);
        return ResponseEntity.noContent().build();
    }
}
