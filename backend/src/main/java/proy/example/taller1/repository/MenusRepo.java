package proy.example.taller1.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import proy.example.taller1.model.Menus;

public interface MenusRepo
        extends JpaRepository<Menus, Integer>,
                JpaSpecificationExecutor<Menus> {

    Optional<Menus> findByNombreIgnoreCase(String nombre);

    // Consulta nativa que busca los menús asignados a un Rol a través de la tabla ROLME
    @Query(value = "SELECT m.* FROM menus m " +
                   "JOIN rolme rm ON m.codm = rm.codm " +
                   "JOIN roles r ON rm.codr = r.codr " +
                   "WHERE r.nombre = :rolNombre AND m.estado = 1 " +
                   "ORDER BY m.codm", nativeQuery = true)
    List<Menus> buscarMenusPorRol(@Param("rolNombre") String rolNombre);
}