package proy.example.taller1.specification;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import proy.example.taller1.model.Autores;
import proy.example.taller1.model.Textos;
import proy.example.taller1.model.Tipos;

public final class TextosSpecification {

    private TextosSpecification() {
    }

    public static Specification<Textos> conFiltros(
            String filtro,
            String estado,
            Integer code,
            Integer coda,
            Integer codtipo) {

        return (root, query, criteriaBuilder) -> {

            List<Predicate> predicados = new ArrayList<>();

            if (filtro != null && !filtro.trim().isEmpty()) {

                Predicate porTitulo = FiltrosSpecification.contiene(
                        criteriaBuilder,
                        root.<String>get("titulo"),
                        filtro
                );

                Subquery<Integer> subconsultaAutores =
                        query.subquery(Integer.class);

                Root<Textos> textoAutor =
                        subconsultaAutores.from(Textos.class);

                Join<Textos, Autores> autores =
                        textoAutor.join("autores");

                Expression<String> nombreCompleto =
                        criteriaBuilder.concat(
                                criteriaBuilder.concat(
                                        autores.<String>get("nombre"),
                                        " "
                                ),
                                criteriaBuilder.concat(
                                        criteriaBuilder.concat(
                                                criteriaBuilder.coalesce(
                                                        autores.<String>get("ap"),
                                                        ""
                                                ),
                                                " "
                                        ),
                                        criteriaBuilder.coalesce(
                                                autores.<String>get("am"),
                                                ""
                                        )
                                )
                        );

                subconsultaAutores
                        .select(textoAutor.<Integer>get("codt"))
                        .where(
                                criteriaBuilder.and(
                                        criteriaBuilder.equal(
                                                textoAutor.<Integer>get("codt"),
                                                root.<Integer>get("codt")
                                        ),
                                        FiltrosSpecification.contiene(
                                                criteriaBuilder,
                                                nombreCompleto,
                                                filtro
                                        )
                                )
                        );

                predicados.add(
                        criteriaBuilder.or(
                                porTitulo,
                                criteriaBuilder.exists(subconsultaAutores)
                        )
                );
            }

            if (code != null) {
                predicados.add(
                        criteriaBuilder.equal(
                                root.get("editorial").get("code"),
                                code
                        )
                );
            }

            if (coda != null) {
                predicados.add(
                        criteriaBuilder.equal(
                                root.get("area").get("coda"),
                                coda
                        )
                );
            }

            if (codtipo != null) {

                Subquery<Integer> subconsultaTipos =
                        query.subquery(Integer.class);

                Root<Textos> textoTipo =
                        subconsultaTipos.from(Textos.class);

                Join<Textos, Tipos> tipos =
                        textoTipo.join("tipos");

                subconsultaTipos
                        .select(textoTipo.<Integer>get("codt"))
                        .where(
                                criteriaBuilder.and(
                                        criteriaBuilder.equal(
                                                textoTipo.<Integer>get("codt"),
                                                root.<Integer>get("codt")
                                        ),
                                        criteriaBuilder.equal(
                                                tipos.get("codtipo"),
                                                codtipo
                                        )
                                )
                        );

                predicados.add(
                        criteriaBuilder.exists(subconsultaTipos)
                );
            }

            predicados.add(
                    FiltrosSpecification.estado(
                            root,
                            criteriaBuilder,
                            estado
                    )
            );

            return criteriaBuilder.and(
                    predicados.toArray(new Predicate[0])
            );
        };
    }
}
