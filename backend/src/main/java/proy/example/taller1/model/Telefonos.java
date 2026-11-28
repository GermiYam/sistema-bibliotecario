package proy.example.taller1.model;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import jakarta.persistence.Column;

@Entity
@Table(name = "telefonos")
@IdClass(TelefonosId.class)
public class Telefonos {

    @Id
    @Column(name = "codper")
    private Integer codper;

    @Id
    @Column(name = "numero", length = 20)
    private String numero;

    public Telefonos() {
    }

    public Telefonos(Integer codper, String numero) {
        this.codper = codper;
        this.numero = numero;
    }

    public Integer getCodper() {
        return codper;
    }

    public void setCodper(Integer codper) {
        this.codper = codper;
    }

    public String getNumero() {
        return numero;
    }

    public void setNumero(String numero) {
        this.numero = numero;
    }
}