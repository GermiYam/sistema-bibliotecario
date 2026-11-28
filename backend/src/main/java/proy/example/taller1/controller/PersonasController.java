	package proy.example.taller1.controller;
	
	import java.io.IOException;

	import java.util.List;
	
	import org.springframework.beans.factory.annotation.Autowired;
	import org.springframework.core.io.Resource;
	import org.springframework.http.HttpHeaders;
	import org.springframework.http.MediaType;
	import org.springframework.http.ResponseEntity;
	import org.springframework.web.bind.annotation.GetMapping;
	import org.springframework.web.bind.annotation.PathVariable;
	import org.springframework.web.bind.annotation.PutMapping;
	import org.springframework.web.bind.annotation.RequestMapping;
	import org.springframework.web.bind.annotation.RequestParam;
	import org.springframework.web.bind.annotation.RestController;
	import org.springframework.web.multipart.MultipartFile;
	
	import proy.example.taller1.model.Personas;
	import proy.example.taller1.repository.PersonasRepo;
	import proy.example.taller1.service.FotoService;
	
	import org.springframework.security.core.Authentication;
	import org.springframework.security.core.GrantedAuthority;
	
	import proy.example.taller1.model.Usuarios;
	import proy.example.taller1.repository.UsuariosRepo;
	
	import proy.example.taller1.model.dto.PersonasPageResponseDTO;
	import proy.example.taller1.service.PersonasService;
	
	import org.springframework.http.HttpStatus;
	import proy.example.taller1.model.dto.PersonaDetalleDTO;
	
	import org.springframework.web.bind.annotation.PostMapping;
	
	import proy.example.taller1.model.dto.PersonaCrearDTO;
	import org.springframework.web.bind.annotation.RequestPart;
	
	import org.springframework.web.bind.annotation.RequestBody;
	
	@RestController
	@RequestMapping("/api")
	public class PersonasController {
	
	    @Autowired
	    private PersonasRepo personasRepo;
	
	    @Autowired
	    private FotoService fotoService;
	    
	    @Autowired
	    private UsuariosRepo usuariosRepo;
	    
	    @Autowired
	    private PersonasService personasService;
	
	    @GetMapping("/personas")
	    public List<Personas> listarPersonas() {
	        return personasRepo.findAll();
	    }
	    
	    @GetMapping("/personas/gestion")
	    public ResponseEntity<?> buscarParaGestion(
	            @RequestParam(defaultValue = "") String nombre,
	            @RequestParam(defaultValue = "TODOS") String tipoper,
	            @RequestParam(defaultValue = "TODOS") String estado,
	            @RequestParam(defaultValue = "0") int page,
	            @RequestParam(defaultValue = "15") int size) {
	
	        try {
	
	            PersonasPageResponseDTO	 resultado =
	                    personasService.buscarPersonas(
	                            nombre,
	                            tipoper,
	                            estado,
	                            page,
	                            size
	                    );
	
	            return ResponseEntity.ok(resultado);
	
	        } catch (IllegalArgumentException e) {
	
	            return ResponseEntity
	                    .badRequest()
	                    .body(e.getMessage());
	        }
	    }
	
    @GetMapping("/personas/foto/{codper}")
    public ResponseEntity<Resource> obtenerFoto(
            @PathVariable int codper,
            Authentication authentication) {

        try {
            // 1. Solo el propio usuario o un ADMIN pueden ver la foto
            boolean esAdmin = authentication.getAuthorities()
                    .stream()
                    .map(GrantedAuthority::getAuthority)
                    .anyMatch(rol -> rol.equals("ROLE_ADMIN"));

            if (!esAdmin) {
                Usuarios usuarioActual =
                        usuariosRepo.findById(authentication.getName())
                        .orElse(null);

                if (usuarioActual == null
                        || usuarioActual.getCodper() != codper) {

                    return ResponseEntity
                            .status(HttpStatus.FORBIDDEN)
                            .build();
                }
            }

            // 2. Buscar persona
	            Personas persona =
	                    personasRepo.findById(codper).orElse(null);
	
	            if (persona == null) {
	                return ResponseEntity.notFound().build();
	            }
	
	            // 3. Obtener nombre de la foto
	            String nombreFoto = persona.getFoto();
	
	            if (nombreFoto == null || nombreFoto.isBlank()) {
	                return ResponseEntity.notFound().build();
	            }
	
	            // 4. Buscar archivo fisico
	            Resource foto =
	                    fotoService.obtenerFoto(codper, nombreFoto);
	
	            // 5. Determinar tipo de contenido
	            String tipoContenido =
	                    MediaType.APPLICATION_OCTET_STREAM_VALUE;
	
	            String nombreMinuscula =
	                    nombreFoto.toLowerCase();
	
	            if (nombreMinuscula.endsWith(".jpg") ||
	                nombreMinuscula.endsWith(".jpeg")) {
	
	                tipoContenido =
	                        MediaType.IMAGE_JPEG_VALUE;
	
	            } else if (nombreMinuscula.endsWith(".png")) {
	
	                tipoContenido =
	                        MediaType.IMAGE_PNG_VALUE;
	            }
	
	            // 6. Devolver fotografia
	            return ResponseEntity.ok()
	                    .contentType(
	                        MediaType.parseMediaType(tipoContenido)
	                    )
	                    .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        "inline; filename=\"" + nombreFoto + "\""
	                    )
	                    .body(foto);
	
	        } catch (IOException e) {
	
	            return ResponseEntity.notFound().build();
	        }
	    }
	    
	    @GetMapping("/personas/foto")
	    public ResponseEntity<Resource> obtenerMiFoto(
	            Authentication authentication) {

	        try {
	            String login = authentication.getName();

	            Usuarios usuario =
	                    usuariosRepo.findById(login).orElse(null);

	            if (usuario == null) {
	                return ResponseEntity
	                        .status(HttpStatus.UNAUTHORIZED)
	                        .build();
	            }

	            int codper = usuario.getCodper();

	            Personas persona =
	                    personasRepo.findById(codper).orElse(null);

	            if (persona == null) {
	                return ResponseEntity
	                        .notFound()
	                        .build();
	            }

	            String nombreFoto = persona.getFoto();

	            if (nombreFoto == null || nombreFoto.isBlank()) {
	                return ResponseEntity
	                        .notFound()
	                        .build();
	            }

	            Resource foto =
	                    fotoService.obtenerFoto(codper, nombreFoto);

	            String tipoContenido =
	                    MediaType.APPLICATION_OCTET_STREAM_VALUE;

	            String nombreMinuscula =
	                    nombreFoto.toLowerCase();

	            if (nombreMinuscula.endsWith(".jpg") ||
	                nombreMinuscula.endsWith(".jpeg")) {

	                tipoContenido =
	                        MediaType.IMAGE_JPEG_VALUE;

	            } else if (nombreMinuscula.endsWith(".png")) {

	                tipoContenido =
	                        MediaType.IMAGE_PNG_VALUE;
	            }

	            return ResponseEntity.ok()
	                    .contentType(
	                        MediaType.parseMediaType(tipoContenido)
	                    )
	                    .header(
	                        HttpHeaders.CONTENT_DISPOSITION,
	                        "inline; filename=\"" + nombreFoto + "\""
	                    )
	                    .body(foto);

	        } catch (IOException e) {

	            return ResponseEntity
	                    .notFound()
	                    .build();
	        }
	    }
	
    @PutMapping(
            value = "/personas/foto",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> cambiarMiFoto(
            @RequestParam("foto") MultipartFile archivo,
            Authentication authentication) {

        Usuarios usuarioActual =
                usuariosRepo.findById(authentication.getName())
                .orElse(null);

        if (usuarioActual == null) {
            return ResponseEntity.status(401)
                    .body("Usuario no encontrado");
        }

        return cambiarFotoPorCodper(
                usuarioActual.getCodper(),
                archivo,
                authentication);
    }

    @PutMapping(
            value = "/personas/foto/{codper}",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> cambiarFoto(
            @PathVariable int codper,
            @RequestParam("foto") MultipartFile archivo,
            Authentication authentication) {

        return cambiarFotoPorCodper(
                codper,
                archivo,
                authentication);
    }

    private ResponseEntity<?> cambiarFotoPorCodper(
            int codper,
            MultipartFile archivo,
            Authentication authentication) {

        String nuevaFoto = null;

	        try {

	            Personas persona =
	                    personasRepo.findById(codper).orElse(null);

	            if (persona == null) {
	                return ResponseEntity.notFound().build();
	            }

	            boolean esAdmin = authentication.getAuthorities()
	                    .stream()
	                    .map(GrantedAuthority::getAuthority)
	                    .anyMatch(rol -> rol.equals("ROLE_ADMIN"));

	            Usuarios usuarioActual =
	                    usuariosRepo.findById(authentication.getName())
	                    .orElse(null);

	            if (usuarioActual == null) {
	                return ResponseEntity.status(401)
	                        .body("Usuario no encontrado");
	            }

	            if (!esAdmin &&
	                usuarioActual.getCodper() != codper) {

	                return ResponseEntity.status(403)
	                        .body("No tiene permiso para cambiar esta fotografia");
	            }

	            String fotoAnterior = persona.getFoto();

	            nuevaFoto =
	                    fotoService.guardarFoto(archivo, codper);

	            persona.setFoto(nuevaFoto);

	            personasRepo.save(persona);

	            if (fotoAnterior != null &&
	                !fotoAnterior.isBlank()) {

	            	String extensionAnterior =
	            	        fotoService.obtenerExtension(fotoAnterior);

	            	String extensionNueva =
	            	        fotoService.obtenerExtension(nuevaFoto);

	                if (!extensionAnterior.equals(extensionNueva)) {

	                    fotoService.eliminarFoto(
	                            codper,
	                            fotoAnterior
	                    );
	                }
	            }

	            return ResponseEntity.ok(
	                    "Fotografia actualizada correctamente"
	            );

	        } catch (IllegalArgumentException e) {

	            return ResponseEntity
	                    .badRequest()
	                    .body(e.getMessage());

	        } catch (IOException e) {
	        	
	            if (nuevaFoto != null) {

	                try {

	                    fotoService.eliminarFoto(
	                            codper,
	                            nuevaFoto
	                    );

	                } catch (IOException errorFoto) {
	                    //no reemplazamos el error original
	                }
	            }

	            return ResponseEntity
	                    .internalServerError()
	                    .body("No se pudo guardar la fotografia");
	        }
	    }
	    
	    
	    @GetMapping("/personas/{codper}/detalle")
	    public ResponseEntity<?> obtenerDetallePersona(
	            @PathVariable int codper) {
	
	        try {
	
	            PersonaDetalleDTO resultado =
	                    personasService.obtenerDetallePersona(codper);
	
	            return ResponseEntity.ok(resultado);
	
	        } catch (IllegalArgumentException e) {
	
	            return ResponseEntity
	                    .status(HttpStatus.NOT_FOUND)
	                    .body(e.getMessage());
	        }
	    }
	    
	    @PostMapping(
	            value = "/personas",
	            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
	    )
	    public ResponseEntity<?> crearPersona(
	            @RequestPart("datos") PersonaCrearDTO dto,
	            @RequestPart(value = "foto", required = false) MultipartFile foto) {
	
	        try {
	
	            PersonaDetalleDTO persona =
	                    personasService.crearPersona(dto, foto);
	
	            return ResponseEntity
	                    .status(HttpStatus.CREATED)
	                    .body(persona);
	
	        } catch (IllegalArgumentException e) {
	
	            return ResponseEntity
	                    .badRequest()
	                    .body(e.getMessage());
	
	        }
	    }
	    
	    @PutMapping("/personas/{codper}")
	    public ResponseEntity<?> modificarPersona(
	            @PathVariable int codper,
	            @RequestBody PersonaCrearDTO dto) {

	        try {
	            PersonaDetalleDTO persona =
	                    personasService.modificarPersona(codper, dto);

	            return ResponseEntity.ok(persona);

	        } catch (IllegalArgumentException e) {

	            if (e.getMessage().equals("La persona no existe")) {
	                return ResponseEntity.status(HttpStatus.NOT_FOUND)
	                        .body(e.getMessage());
	            }

	            return ResponseEntity.badRequest()
	                    .body(e.getMessage());
	        }
	    }
	    
	    @PutMapping("/personas/{codper}/baja")
	    public ResponseEntity<?> darDeBajaPersona(
	            @PathVariable int codper) {

	        try {
	            personasService.darDeBajaPersona(codper);

	            return ResponseEntity.ok(
	                    "Persona dada de baja correctamente");

	        } catch (IllegalArgumentException e) {

	            if (e.getMessage().equals("La persona no existe")) {
	                return ResponseEntity
	                        .status(HttpStatus.NOT_FOUND)
	                        .body(e.getMessage());
	            }

	            return ResponseEntity
	                    .badRequest()
	                    .body(e.getMessage());
	        }
	    }
	    
	    @PutMapping("/personas/{codper}/habilitar")
	    public ResponseEntity<?> habilitarPersona(
	            @PathVariable int codper) {

	        try {
	            personasService.habilitarPersona(codper);

	            return ResponseEntity.ok(
	                    "Persona habilitada correctamente");

	        } catch (IllegalArgumentException e) {

	            if (e.getMessage().equals("La persona no existe")) {
	                return ResponseEntity
	                        .status(HttpStatus.NOT_FOUND)
	                        .body(e.getMessage());
	            }

	            return ResponseEntity
	                    .badRequest()
	                    .body(e.getMessage());
	        }
	    }
	}