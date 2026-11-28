package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import proy.example.taller1.model.Telefonos;
import proy.example.taller1.model.TelefonosId;

public interface TelefonosRepo
        extends JpaRepository<Telefonos, TelefonosId> {

    List<Telefonos> findByCodper(Integer codper);

    void deleteByCodper(Integer codper);
}