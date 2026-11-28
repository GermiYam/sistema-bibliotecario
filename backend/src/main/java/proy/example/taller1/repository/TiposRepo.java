package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import proy.example.taller1.model.Tipos;

public interface TiposRepo
        extends JpaRepository<Tipos, Integer>,
                JpaSpecificationExecutor<Tipos> {

    List<Tipos> findByEstadoOrderByNombreAsc(int estado);
}
