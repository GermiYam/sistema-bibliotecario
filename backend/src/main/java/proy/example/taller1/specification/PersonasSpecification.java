package proy.example.taller1.specification;

import jakarta.persistence.criteria.Expression;

import jakarta.persistence.criteria.Predicate;

import org.springframework.data.jpa.domain.Specification;

import proy.example.taller1.model.Personas;

public class PersonasSpecification {

    private PersonasSpecification() {
        //clase de utilidad
    }

    public static Specification<Personas> conFiltros(
            String nombre,
            String tipoper,
            String estado) {

        return (root, query, criteriaBuilder) -> {

            Predicate condiciones =
                    criteriaBuilder.conjunction();

            if (nombre != null && !nombre.trim().isEmpty()) {

                String textoBusqueda =
                        nombre.trim().toLowerCase();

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

                Expression<String> nombreNormalizado =
                        criteriaBuilder.function(
                                "unaccent",
                                String.class,
                                criteriaBuilder.lower(
                                        nombreCompleto
                                )
                        );

                Expression<String> textoNormalizado =
                        criteriaBuilder.function(
                                "unaccent",
                                String.class,
                                criteriaBuilder.literal(
                                        textoBusqueda
                                )
                        );

                condiciones = criteriaBuilder.and(
                        condiciones,
                        criteriaBuilder.like(
                                nombreNormalizado,
                                criteriaBuilder.concat(
                                        "%",
                                        criteriaBuilder.concat(
                                                textoNormalizado,
                                                "%"
                                        )
                                )
                        )
                );
            }
            
            if (tipoper != null
                    && !tipoper.trim().isEmpty()
                    && !tipoper.equalsIgnoreCase("TODOS")) {

                condiciones = criteriaBuilder.and(
                        condiciones,
                        criteriaBuilder.equal(
                                root.get("tipoper"),
                                tipoper
                        )
                );
            }
            
            if (estado != null
                    && !estado.trim().isEmpty()
                    && !estado.equalsIgnoreCase("TODOS")) {

                int estadoNumerico =
                        Integer.parseInt(estado);

                condiciones = criteriaBuilder.and(
                        condiciones,
                        criteriaBuilder.equal(
                                root.get("estado"),
                                estadoNumerico
                        )
                );
            }

            return condiciones;
        };
    }
}