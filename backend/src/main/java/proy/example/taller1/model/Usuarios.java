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
@Table(name = "usuarios")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Usuarios {

    @Id
    @Column(name = "login", length = 15)
    private String login;

    @Column(name = "passwd", length = 200, nullable = false)
    private String passwd;

    @Column(name = "estado")
    private int estado;

    @Column(name = "codper")
    private int codper;
}