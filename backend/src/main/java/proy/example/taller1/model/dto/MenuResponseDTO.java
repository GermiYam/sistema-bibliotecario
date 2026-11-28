package proy.example.taller1.model.dto;

import java.util.List;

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
public class MenuResponseDTO {

    private int codm;
    private String nombre;
    private List<ProcesoResponseDTO> procesos;
}