package proy.example.taller1.model;

import java.io.Serializable;
import java.util.Objects;

public class TelefonosId implements Serializable {

    private Integer codper;
    private String numero;

    public TelefonosId() {
    }

    public TelefonosId(Integer codper, String numero) {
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

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;

        if (!(o instanceof TelefonosId)) return false;

        TelefonosId that = (TelefonosId) o;

        return Objects.equals(codper, that.codper)
                && Objects.equals(numero, that.numero);
    }

    @Override
    public int hashCode() {
        return Objects.hash(codper, numero);
    }
}