package proy.example.taller1.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import proy.example.taller1.model.Procesos;

public interface ProcesosRepo extends JpaRepository<Procesos, Integer> {

    // Consulta nativa que busca los procesos de un Menú a través de la tabla MEPRO
    @Query(value = "SELECT p.* FROM procesos p " +
                   "JOIN mepro mp ON p.codp = mp.codp " +
                   "WHERE mp.codm = :codm AND p.estado = 1 " +
                   "ORDER BY p.codp", nativeQuery = true)
    List<Procesos> buscarProcesosPorMenu(@Param("codm") int codm);
}