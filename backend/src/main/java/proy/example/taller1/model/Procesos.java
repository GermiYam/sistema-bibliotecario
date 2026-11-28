package proy.example.taller1.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "procesos")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Procesos {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "codp")
    private int codp;

    @Column(name = "nombre", length = 40, nullable = false)
    private String nombre;

    @Column(name = "enlace", length = 60, nullable = false)
    private String enlace;

    @Column(name = "estado", nullable = false)
    private int estado;
}