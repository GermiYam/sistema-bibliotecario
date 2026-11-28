package proy.example.taller1.specification;

import org.springframework.data.jpa.domain.Specification;

import proy.example.taller1.model.Editoriales;

public final class EditorialesSpecification {

    private EditorialesSpecification() {
    }

    public static Specification<Editoriales> conFiltros(
            String nombre,
            String estado) {

        return (root, query, criteriaBuilder) ->
                criteriaBuilder.and(
                        FiltrosSpecification.contiene(
                                criteriaBuilder,
                                root.<String>get("nombre"),
                                nombre
                        ),
                        FiltrosSpecification.estado(
                                root,
                                criteriaBuilder,
                                estado
                        )
                );
    }
}
