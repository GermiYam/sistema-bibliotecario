package proy.example.taller1.specification;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;

import proy.example.taller1.util.CatalogosUtils;

public final class FiltrosSpecification {

    private FiltrosSpecification() {
    }

    public static Predicate contiene(
            CriteriaBuilder criteriaBuilder,
            Expression<String> campo,
            String texto) {

        if (texto == null || texto.trim().isEmpty()) {
            return criteriaBuilder.conjunction();
        }

        String textoBusqueda = texto.trim().toLowerCase();

        Expression<String> campoNormalizado =
                criteriaBuilder.function(
                        "unaccent",
                        String.class,
                        criteriaBuilder.lower(campo)
                );

        Expression<String> textoNormalizado =
                criteriaBuilder.function(
                        "unaccent",
                        String.class,
                        criteriaBuilder.literal(textoBusqueda)
                );

        return criteriaBuilder.like(
                campoNormalizado,
                criteriaBuilder.concat(
                        "%",
                        criteriaBuilder.concat(
                                textoNormalizado,
                                "%"
                        )
                )
        );
    }

    public static <T> Predicate estado(
            Root<T> root,
            CriteriaBuilder criteriaBuilder,
            String estado) {

        if (estado == null
                || estado.trim().isEmpty()
                || estado.equalsIgnoreCase(CatalogosUtils.TODOS)) {

            return criteriaBuilder.conjunction();
        }

        return criteriaBuilder.equal(
                root.get("estado"),
                Integer.parseInt(estado)
        );
    }
}
