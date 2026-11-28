package proy.example.taller1.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import proy.example.taller1.model.Textos;

public interface TextosRepo
        extends JpaRepository<Textos, Integer>,
                JpaSpecificationExecutor<Textos> {

    @Query(
            value = "SELECT codtipo, docum FROM tipotex WHERE codt = :codt",
            nativeQuery = true
    )
    List<Object[]> buscarDocumentos(@Param("codt") int codt);

    @Modifying(flushAutomatically = true)
    @Query(
            value = "UPDATE tipotex SET docum = CAST(:docum AS varchar) "
                    + "WHERE codt = :codt AND codtipo = :codtipo",
            nativeQuery = true
    )
    int actualizarDocumento(
            @Param("codt") int codt,
            @Param("codtipo") int codtipo,
            @Param("docum") String docum
    );
}
