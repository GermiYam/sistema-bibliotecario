package proy.example.taller1.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;


import proy.example.taller1.model.Personas;

public interface PersonasRepo
        extends JpaRepository<Personas, Integer>,
                JpaSpecificationExecutor<Personas> {

    //busca los datos personales mediante codper
    @Query(
        value = "SELECT * FROM personas WHERE codper = :cod",
        nativeQuery = true
    )
    Personas buscarPorCodperNativo(@Param("cod") int cod);

    //busca la cedula de una persona mediante codper
    @Query(
        value = "SELECT d.ci FROM datos d WHERE d.codper = :cod",
        nativeQuery = true
    )
    Integer buscarCedulaPorCodper(@Param("cod") int cod);

    //busca el codper mediante la cedula
    @Query(
        value = "SELECT d.codper FROM datos d WHERE d.ci = :cedula",
        nativeQuery = true
    )
    Integer buscarCodperPorCedula(@Param("cedula") int cedula);
    
    @Query("""
    	    SELECT u.codper
    	    FROM Usuarios u
    	    WHERE u.codper IN :codpers
    	""")
    	List<Integer> buscarCodpersConUsuario(
    	        @Param("codpers") List<Integer> codpers);
}