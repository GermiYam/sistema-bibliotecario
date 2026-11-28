package proy.example.taller1.controller;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.multipart.MultipartHttpServletRequest;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.PageResponseDTO;
import proy.example.taller1.model.dto.TextoRequestDTO;
import proy.example.taller1.model.dto.TextoResponseDTO;
import proy.example.taller1.service.TextosService;

@RestController
@RequestMapping("/api/textos")
@RequiredArgsConstructor
public class TextosController {

    private final TextosService textosService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<TextoResponseDTO>> listar(
            @RequestParam(defaultValue = "") String filtro,
            @RequestParam(defaultValue = "TODOS") String estado,
            @RequestParam(required = false) Integer code,
            @RequestParam(required = false) Integer coda,
            @RequestParam(required = false) Integer codtipo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {

        return ResponseEntity.ok(
                textosService.buscar(
                        filtro,
                        estado,
                        code,
                        coda,
                        codtipo,
                        page,
                        size
                )
        );
    }

    @GetMapping("/{codt}")
    public ResponseEntity<TextoResponseDTO> obtener(
            @PathVariable int codt) {

        return ResponseEntity.ok(textosService.obtener(codt));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<TextoResponseDTO> crear(
            @Valid @RequestPart("texto") TextoRequestDTO dto,
            MultipartHttpServletRequest solicitud) {

        TextoResponseDTO texto = textosService.crear(
                dto,
                archivosDocumentos(solicitud)
        );

        URI ubicacion = ServletUriComponentsBuilder
                .fromCurrentRequest()
                .path("/{codt}")
                .buildAndExpand(texto.getCodt())
                .toUri();

        return ResponseEntity.created(ubicacion).body(texto);
    }

    @PutMapping(
            value = "/{codt}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<TextoResponseDTO> modificar(
            @PathVariable int codt,
            @Valid @RequestPart("texto") TextoRequestDTO dto,
            MultipartHttpServletRequest solicitud) {

        return ResponseEntity.ok(
                textosService.actualizar(
                        codt,
                        dto,
                        archivosDocumentos(solicitud)
                )
        );
    }

    private Map<String, MultipartFile> archivosDocumentos(
            MultipartHttpServletRequest solicitud) {

        Map<String, MultipartFile> archivos =
                new HashMap<>(solicitud.getFileMap());
        // "texto" contiene el JSON recibido por @RequestPart, no es un PDF.
        archivos.remove("texto");
        return archivos;
    }

    @PutMapping("/{codt}/baja")
    public ResponseEntity<String> darDeBaja(
            @PathVariable int codt) {

        textosService.darDeBaja(codt);

        return ResponseEntity.ok(
                "Texto dado de baja correctamente"
        );
    }

    @PutMapping("/{codt}/habilitar")
    public ResponseEntity<String> habilitar(
            @PathVariable int codt) {

        textosService.habilitar(codt);

        return ResponseEntity.ok(
                "Texto habilitado correctamente"
        );
    }
}
