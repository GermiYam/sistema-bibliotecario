package proy.example.taller1.controller;

import java.util.ArrayList;

import java.util.Collection;
import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import proy.example.taller1.model.Menus;
import proy.example.taller1.model.Procesos;
import proy.example.taller1.model.dto.MenuResponseDTO;
import proy.example.taller1.model.dto.ProcesoResponseDTO;
import proy.example.taller1.repository.MenusRepo;
import proy.example.taller1.repository.ProcesosRepo;

@RestController
@RequestMapping("/api")
public class MenuController {

    @Autowired
    private MenusRepo menusRepo;

    @Autowired
    private ProcesosRepo procesosRepo;

    @GetMapping("/menus")
    public ResponseEntity<List<MenuResponseDTO>> obtenerMenusPorRol(
            @RequestParam String rol,
            Authentication authentication) {

        // Roles que realmente tiene el usuario autenticado
        Collection<? extends GrantedAuthority> authorities =
                authentication.getAuthorities();

        // Verificamos que el rol solicitado pertenece al usuario
        boolean tieneRol = authorities.stream()
                .anyMatch(authority ->
                        authority.getAuthority().equals(rol));

        if (!tieneRol) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        // Buscamos solamente los menús correspondientes al rol
        List<Menus> menus =
                menusRepo.buscarMenusPorRol(rol);

        List<MenuResponseDTO> respuesta =
                new ArrayList<>();

        for (Menus menu : menus) {

        	List<Procesos> procesos =
        	        procesosRepo.buscarProcesosPorMenu(
        	                menu.getCodm()
        	        );

        	List<ProcesoResponseDTO> procesosDTO =
        	        procesos.stream()
        	                .map(proceso -> ProcesoResponseDTO.builder()
        	                        .codp(proceso.getCodp())
        	                        .nombre(proceso.getNombre())
        	                        .enlace(proceso.getEnlace())
        	                        .estado(proceso.getEstado())
        	                        .build())
        	                .toList();

        	MenuResponseDTO dto =
        	        MenuResponseDTO.builder()
        	                .codm(menu.getCodm())
        	                .nombre(menu.getNombre())
        	                .procesos(procesosDTO)
        	                .build();

            respuesta.add(dto);
        }

        return ResponseEntity.ok(respuesta);
    }
}