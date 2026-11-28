package proy.example.taller1.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "ejemplares")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Ejemplares {

    @Id
    @Column(name = "codinv")
    private int codinv;

    @Column(name = "disponible", nullable = false)
    private int disponible;

    @Column(name = "estado", nullable = false)
    private int estado;

    @Column(name = "codt", nullable = false)
    private int codt;

    @Column(name = "per_resp", length = 15, nullable = false)
    private String perResp;

    @Column(name = "per_anula", length = 15)
    private String perAnula;
}
