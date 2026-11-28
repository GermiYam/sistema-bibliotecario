package proy.example.taller1.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import proy.example.taller1.model.Ejemplares;

public interface EjemplaresRepo extends JpaRepository<Ejemplares, Integer> {

    Page<Ejemplares> findByCodtAndEstado(
            int codt,
            int estado,
            Pageable pageable
    );

    @Query(
            value = "SELECT EXISTS (SELECT 1 FROM dprestamo WHERE codinv = :codinv) "
                    + "OR EXISTS (SELECT 1 FROM ddevol WHERE codinv = :codinv)",
            nativeQuery = true
    )
    boolean tienePrestamosODevoluciones(@Param("codinv") int codinv);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(
            value = "UPDATE ejemplares SET codinv = :nuevo WHERE codinv = :anterior",
            nativeQuery = true
    )
    int actualizarCodigo(
            @Param("anterior") int anterior,
            @Param("nuevo") int nuevo
    );

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Ejemplares e
            SET e.estado = 0, e.perAnula = :login
            WHERE e.codinv = :codinv AND e.estado = 1 AND e.disponible = 1
            """)
    int darDeBajaSiEstaLibre(
            @Param("codinv") int codinv,
            @Param("login") String login
    );

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Ejemplares e
            SET e.estado = 1, e.perAnula = null
            WHERE e.codinv = :codinv AND e.estado = 0
            """)
    int habilitarSiEstaDeBaja(@Param("codinv") int codinv);
}
