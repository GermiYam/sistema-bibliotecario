package proy.example.taller1.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "datos")
public class Datos {

    @Id
    @Column(name = "ci")
    private Integer ci;

    @Column(name = "codper", nullable = false)
    private Integer codper;

    public Datos() {
    }

    public Datos(Integer ci, Integer codper) {
        this.ci = ci;
        this.codper = codper;
    }

    public Integer getCi() {
        return ci;
    }

    public void setCi(Integer ci) {
        this.ci = ci;
    }

    public Integer getCodper() {
        return codper;
    }

    public void setCodper(Integer codper) {
        this.codper = codper;
    }
}