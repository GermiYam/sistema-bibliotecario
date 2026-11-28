package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import proy.example.taller1.model.Rolusu;
import proy.example.taller1.model.RolusuId;

public interface RolusuRepo extends JpaRepository<Rolusu, RolusuId> {

    @Query("""
        SELECT r.nombre
        FROM Roles r
        INNER JOIN Rolusu ru ON r.codr = ru.codr
        WHERE ru.login = :login
        AND r.estado = 1
    """)
    List<String> buscarNombresRolesPorLogin(@Param("login") String login);
}