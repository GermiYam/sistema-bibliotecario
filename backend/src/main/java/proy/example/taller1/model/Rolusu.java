package proy.example.taller1.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "rolusu")
@IdClass(RolusuId.class)
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Rolusu {

    @Id
    @Column(name = "codr")
    private int codr;

    @Id
    @Column(name = "login", length = 15)
    private String login;
}