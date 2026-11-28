package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import proy.example.taller1.model.Editoriales;

public interface EditorialesRepo
        extends JpaRepository<Editoriales, Integer>,
                JpaSpecificationExecutor<Editoriales> {

    List<Editoriales> findByEstadoOrderByNombreAsc(int estado);
}
