package proy.example.taller1.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import proy.example.taller1.model.Datos;

public interface DatosRepo extends JpaRepository<Datos, Integer> {

    boolean existsByCi(Integer ci);
}