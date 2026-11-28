package proy.example.taller1.config;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import proy.example.taller1.security.jwt.JwtAuthenticationFilter;

import jakarta.servlet.http.HttpServletResponse;

@Configuration
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        return http
                .csrf(csrf -> csrf.disable())

                .cors(cors -> {})

                .sessionManagement(session ->
                        session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers("/auth/login").permitAll()

                        .requestMatchers("/auth/register")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers("/api/personas/*/usuario")
                        .hasAuthority("ROLE_ADMIN")
                        
                        .requestMatchers("/api/personas/*/usuario/password")
                        .hasAuthority("ROLE_ADMIN")
                        
                        .requestMatchers("/api/personas/*/baja")
                        .hasAuthority("ROLE_ADMIN")
                        
                        .requestMatchers("/api/personas/*/habilitar")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/personas/gestion")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/personas")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/personas/*/detalle")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.POST, "/api/personas")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/personas/foto")
                        .authenticated()

                        .requestMatchers(HttpMethod.PUT, "/api/personas/*")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/areas/opciones")
                        .permitAll()

                        .requestMatchers(HttpMethod.GET, "/api/areas", "/api/areas/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/areas")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/areas", "/api/areas/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/editoriales/opciones")
                        .permitAll()

                        .requestMatchers(HttpMethod.GET, "/api/editoriales", "/api/editoriales/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/editoriales")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/editoriales", "/api/editoriales/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/tipos/opciones")
                        .permitAll()

                        .requestMatchers(HttpMethod.GET, "/api/tipos", "/api/tipos/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/tipos")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/tipos", "/api/tipos/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/autores", "/api/autores/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/autores")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/autores", "/api/autores/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/textos", "/api/textos/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/busqueda", "/api/busqueda/**")
                        .permitAll()

                        .requestMatchers(HttpMethod.POST, "/api/textos")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/textos", "/api/textos/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/ejemplares", "/api/ejemplares/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/ejemplares")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/ejemplares", "/api/ejemplares/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/prestamos/mios", "/api/prestamos/mios/**")
                        .authenticated()

                        .requestMatchers(HttpMethod.GET, "/api/prestamos", "/api/prestamos/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/prestamos")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/prestamos", "/api/prestamos/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/devoluciones", "/api/devoluciones/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.POST, "/api/devoluciones")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/anulacion-devoluciones", "/api/anulacion-devoluciones/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.PUT, "/api/anulacion-devoluciones", "/api/anulacion-devoluciones/**")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO")

                        .requestMatchers(HttpMethod.GET, "/api/asignacion-procesos", "/api/asignacion-procesos/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/asignacion-procesos", "/api/asignacion-procesos/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.DELETE, "/api/asignacion-procesos", "/api/asignacion-procesos/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/asignacion-menus", "/api/asignacion-menus/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/asignacion-menus", "/api/asignacion-menus/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.DELETE, "/api/asignacion-menus", "/api/asignacion-menus/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/asignacion-roles", "/api/asignacion-roles/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/asignacion-roles", "/api/asignacion-roles/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.DELETE, "/api/asignacion-roles", "/api/asignacion-roles/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/roles", "/api/roles/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.POST, "/api/roles")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/roles", "/api/roles/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/menus/gestion")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/menus/*")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.GET, "/api/menus")
                        .hasAnyAuthority("ROLE_ADMIN", "ROLE_BIBLIOTECARIO", "ROLE_USER")

                        .requestMatchers(HttpMethod.POST, "/api/menus")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers(HttpMethod.PUT, "/api/menus", "/api/menus/**")
                        .hasAuthority("ROLE_ADMIN")

                        .requestMatchers("/error").permitAll()

                        .anyRequest().authenticated()
                )
                
                .exceptionHandling(exception -> exception

                        .authenticationEntryPoint(
                                (request, response, authException) -> {
                                    response.sendError(
                                            HttpServletResponse.SC_UNAUTHORIZED,
                                            "No autenticado"
                                    );
                                }
                        )

                        .accessDeniedHandler(
                                (request, response, accessDeniedException) -> {
                                    response.sendError(
                                            HttpServletResponse.SC_FORBIDDEN,
                                            "Acceso denegado"
                                    );
                                }
                        )
                )

                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                )

                .build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration config)
            throws Exception {

        return config.getAuthenticationManager();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOriginPatterns(
                List.of(
                        "http://localhost:*",
                        "http://127.0.0.1:*",
                        "https://localhost",
                        "capacitor://localhost",
                        "http://192.168.*:*",
                        "http://10.*:*",
                        "http://172.16.*:*"
                )
        );

        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "DELETE", "OPTIONS")
        );

        configuration.setAllowedHeaders(
                List.of("*")
        );

        configuration.setExposedHeaders(
                List.of(HttpHeaders.LOCATION)
        );

        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration(
                "/**",
                configuration
        );

        return source;
    }
}
