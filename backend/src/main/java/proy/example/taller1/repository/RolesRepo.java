package proy.example.taller1.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import proy.example.taller1.model.Roles;

public interface RolesRepo
        extends JpaRepository<Roles, Integer>,
                JpaSpecificationExecutor<Roles> {

    Optional<Roles> findByNombreAndEstado(String nombre, int estado);

    Optional<Roles> findByNombreIgnoreCase(String nombre);
}