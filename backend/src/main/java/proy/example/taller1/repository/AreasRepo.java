package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import proy.example.taller1.model.Areas;

public interface AreasRepo
        extends JpaRepository<Areas, Integer>,
                JpaSpecificationExecutor<Areas> {

    List<Areas> findByEstadoOrderByNombreAsc(int estado);
}
