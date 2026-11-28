package proy.example.taller1.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.hibernate.annotations.BatchSize;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "textos")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class Textos {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "codt")
    private int codt;

    @Column(name = "titulo", length = 150, nullable = false)
    private String titulo;

    @Column(name = "resumen", length = 1000)
    private String resumen;

    @Column(name = "isbn", length = 20)
    private String isbn;

    @Column(name = "edicion")
    private Integer edicion;

    @Column(name = "fechapub")
    private LocalDate fechapub;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "coda",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_textos_areas")
    )
    private Areas area;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "code",
            nullable = false,
            foreignKey = @ForeignKey(name = "fk_textos_editoriales")
    )
    private Editoriales editorial;

    @Column(name = "estado", nullable = false)
    @Builder.Default
    private int estado = 1;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "escriben",
            joinColumns = @JoinColumn(name = "codt"),
            inverseJoinColumns = @JoinColumn(name = "coda"),
            foreignKey = @ForeignKey(name = "fk_escriben_textos"),
            inverseForeignKey = @ForeignKey(name = "fk_escriben_autores")
    )
    @OrderBy("ap ASC, am ASC, nombre ASC")
    @BatchSize(size = 25)
    @Builder.Default
    private List<Autores> autores = new ArrayList<>();

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "tipotex",
            joinColumns = @JoinColumn(name = "codt"),
            inverseJoinColumns = @JoinColumn(name = "codtipo"),
            foreignKey = @ForeignKey(name = "fk_tipotex_textos"),
            inverseForeignKey = @ForeignKey(name = "fk_tipotex_tipos")
    )
    @OrderBy("nombre ASC")
    @BatchSize(size = 25)
    @Builder.Default
    private List<Tipos> tipos = new ArrayList<>();
}
