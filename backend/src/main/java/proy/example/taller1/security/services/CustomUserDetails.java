package proy.example.taller1.security.services;

import java.util.Collection;


import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import proy.example.taller1.model.Usuarios;

public class CustomUserDetails implements UserDetails {

    private final Usuarios usuario;
    private final Collection<? extends GrantedAuthority> authorities;

    public CustomUserDetails(
            Usuarios usuario,
            Collection<? extends GrantedAuthority> authorities) {

        this.usuario = usuario;
        this.authorities = authorities;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    @Override
    public String getPassword() {
        return usuario.getPasswd();
    }

    @Override
    public String getUsername() {
        return usuario.getLogin();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return usuario.getEstado() == 1;
    }
}