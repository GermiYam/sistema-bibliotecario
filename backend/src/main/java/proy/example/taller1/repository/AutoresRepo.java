package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import proy.example.taller1.model.Autores;

public interface AutoresRepo
        extends JpaRepository<Autores, Integer>,
                JpaSpecificationExecutor<Autores> {

    List<Autores> findByEstadoOrderByApAscAmAscNombreAsc(int estado);
}
