package proy.example.taller1.security.services;

import java.util.List;

import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import proy.example.taller1.model.Usuarios;
import proy.example.taller1.repository.RolusuRepo;
import proy.example.taller1.repository.UsuariosRepo;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {

    @Autowired
    private UsuariosRepo usuarioRepo;

    @Autowired
    private RolusuRepo rolusuRepo;

    @Override
    public UserDetails loadUserByUsername(String username)
            throws UsernameNotFoundException {

        Usuarios usuario = usuarioRepo.findByLogin(username)
                .orElseThrow(() ->
                        new UsernameNotFoundException(
                                "Usuario no encontrado con el login: "
                                + username
                        )
                );

        List<String> roles =
                rolusuRepo.buscarNombresRolesPorLogin(username);

        List<SimpleGrantedAuthority> authorities =
                (roles == null ? List.<String>of() : roles).stream()
                        .map(SimpleGrantedAuthority::new)
                        .collect(Collectors.toList());
        

        return new CustomUserDetails(
                usuario,
                authorities
        );
    }
}
