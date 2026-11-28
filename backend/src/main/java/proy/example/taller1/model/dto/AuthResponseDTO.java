package proy.example.taller1.model.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder

public class AuthResponseDTO {
	
    private String fecha;
    private String cedula;
    private String user;
    private String token;
    private String username;
    private String mensaje;
}