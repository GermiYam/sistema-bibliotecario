package proy.example.taller1.controller;

import java.nio.charset.StandardCharsets;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.EjemplarBusquedaDTO;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.service.BusquedaEjemplaresDigitalesService;

@RestController
@RequestMapping("/api/busqueda")
@RequiredArgsConstructor
public class BusquedaEjemplaresDigitalesController {

    private final BusquedaEjemplaresDigitalesService service;

    @GetMapping
    public ResponseEntity<PageResponseDTO<EjemplarBusquedaDTO>> buscar(
            @RequestParam(defaultValue = "") String titulo,
            @RequestParam(defaultValue = "") String autor,
            @RequestParam(required = false) Integer coda,
            @RequestParam(required = false) Integer code,
            @RequestParam(required = false) Integer codtipo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        return ResponseEntity.ok(service.buscar(
                titulo,
                autor,
                coda,
                code,
                codtipo,
                page,
                size
        ));
    }

    @GetMapping("/{codt}/documentos/{codtipo}")
    public ResponseEntity<Resource> obtenerDocumento(
            @PathVariable int codt,
            @PathVariable int codtipo) {

        var documento = service.obtenerDocumento(codt, codtipo);
        String nombreSeguro = documento.nombreArchivo()
                .replace("\r", "")
                .replace("\n", "");
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline()
                                .filename(nombreSeguro, StandardCharsets.UTF_8)
                                .build()
                                .toString()
                )
                .body(new FileSystemResource(documento.ruta()));
    }
}
