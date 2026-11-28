package proy.example.taller1.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import proy.example.taller1.model.Usuarios;

public interface UsuariosRepo extends JpaRepository<Usuarios, String> {

    Optional<Usuarios> findByLogin(String login);

    boolean existsByLogin(String login);
    
    boolean existsByCodper(int codper);
    
    Optional<Usuarios> findByCodper(int codper);
}