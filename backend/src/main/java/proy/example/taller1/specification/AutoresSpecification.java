package proy.example.taller1.specification;

import jakarta.persistence.criteria.Expression;

import org.springframework.data.jpa.domain.Specification;

import proy.example.taller1.model.Autores;

public final class AutoresSpecification {

    private AutoresSpecification() {
    }

    public static Specification<Autores> conFiltros(
            String nombre,
            String estado) {

        return (root, query, criteriaBuilder) -> {

            Expression<String> nombreCompleto =
                    criteriaBuilder.concat(
                            criteriaBuilder.concat(
                                    root.<String>get("nombre"),
                                    " "
                            ),
                            criteriaBuilder.concat(
                                    criteriaBuilder.concat(
                                            criteriaBuilder.coalesce(
                                                    root.<String>get("ap"),
                                                    ""
                                            ),
                                            " "
                                    ),
                                    criteriaBuilder.coalesce(
                                            root.<String>get("am"),
                                            ""
                                    )
                            )
                    );

            return criteriaBuilder.and(
                    FiltrosSpecification.contiene(
                            criteriaBuilder,
                            nombreCompleto,
                            nombre
                    ),
                    FiltrosSpecification.estado(
                            root,
                            criteriaBuilder,
                            estado
                    )
            );
        };
    }
}
