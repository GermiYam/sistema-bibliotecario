package proy.example.taller1.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.RolAsignacionUsuarioDTO;
import proy.example.taller1.model.dto.UsuarioAsignacionRolDTO;

@Repository
@RequiredArgsConstructor
public class AsignacionRolesUsuarioRepo {

    private static final RowMapper<UsuarioAsignacionRolDTO> MAPPER_USUARIO =
            (rs, rowNum) -> new UsuarioAsignacionRolDTO(
                    rs.getString("login"),
                    rs.getString("nombre")
            );

    private static final RowMapper<RolAsignacionUsuarioDTO> MAPPER_ROL =
            (rs, rowNum) -> new RolAsignacionUsuarioDTO(
                    rs.getInt("codr"),
                    rs.getString("nombre"),
                    rs.getBoolean("asignado")
            );

    private final JdbcTemplate jdbcTemplate;

    public List<UsuarioAsignacionRolDTO> buscarUsuarios(
            String login,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        String filtro = construirFiltroLogin(login, parametros);
        parametros.add(limite);
        parametros.add(desplazamiento);
        return consultar(
                """
                SELECT u.login,
                       concat_ws(' ',
                           nullif(trim(p.nombre), ''),
                           nullif(trim(concat_ws(' ', p.ap, p.am)), '')
                       ) AS nombre
                FROM usuarios u
                LEFT JOIN personas p ON p.codper = u.codper
                WHERE 1 = 1
                """ + filtro + " ORDER BY u.login LIMIT ? OFFSET ?",
                parametros,
                MAPPER_USUARIO
        );
    }

    public long contarUsuarios(String login) {
        List<Object> parametros = new ArrayList<>();
        String filtro = construirFiltroLogin(login, parametros);
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM usuarios u WHERE 1 = 1" + filtro,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public List<RolAsignacionUsuarioDTO> buscarRoles(
            String login,
            String nombre,
            String asignacion,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        parametros.add(login);
        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        agregarFiltroNombre("r.nombre", nombre, filtros, parametros);
        agregarFiltroAsignacion(asignacion, filtros);
        parametros.add(limite);
        parametros.add(desplazamiento);

        String sql = """
                SELECT r.codr, r.nombre, (ru.codr IS NOT NULL) AS asignado
                FROM roles r
                LEFT JOIN rolusu ru ON ru.codr = r.codr AND ru.login = ?
                """ + filtros + " ORDER BY r.codr LIMIT ? OFFSET ?";
        return consultar(sql, parametros, MAPPER_ROL);
    }

    public long contarRoles(String login, String nombre, String asignacion) {
        List<Object> parametros = new ArrayList<>();
        parametros.add(login);
        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        agregarFiltroNombre("r.nombre", nombre, filtros, parametros);
        agregarFiltroAsignacion(asignacion, filtros);

        Long total = jdbcTemplate.queryForObject(
                """
                SELECT count(*)
                FROM roles r
                LEFT JOIN rolusu ru ON ru.codr = r.codr AND ru.login = ?
                """ + filtros,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public boolean existeUsuario(String login) {
        Boolean existe = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM usuarios WHERE login = ?)",
                Boolean.class,
                login
        );
        return Boolean.TRUE.equals(existe);
    }

    public boolean existeRol(int codr) {
        Boolean existe = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM roles WHERE codr = ?)",
                Boolean.class,
                codr
        );
        return Boolean.TRUE.equals(existe);
    }

    public void asignar(String login, int codr) {
        jdbcTemplate.update(
                """
                INSERT INTO rolusu (codr, login)
                SELECT ?, ?
                WHERE EXISTS (SELECT 1 FROM roles WHERE codr = ?)
                  AND EXISTS (SELECT 1 FROM usuarios WHERE login = ?)
                ON CONFLICT (codr, login) DO NOTHING
                """,
                codr,
                login,
                codr,
                login
        );
    }

    public void quitar(String login, int codr) {
        jdbcTemplate.update(
                "DELETE FROM rolusu WHERE codr = ? AND login = ?",
                codr,
                login
        );
    }

    private String construirFiltroLogin(String login, List<Object> parametros) {
        if (login == null || login.isBlank()) return "";
        parametros.add("%" + login.trim() + "%");
        return " AND lower(u.login) LIKE lower(?)";
    }

    private void agregarFiltroNombre(
            String columna,
            String nombre,
            StringBuilder filtros,
            List<Object> parametros) {

        if (nombre == null || nombre.isBlank()) return;
        filtros.append(" AND lower(unaccent(")
                .append(columna)
                .append(")) LIKE lower(unaccent(?))");
        parametros.add("%" + nombre.trim() + "%");
    }

    private void agregarFiltroAsignacion(
            String asignacion,
            StringBuilder filtros) {

        if ("ASIGNADOS".equals(asignacion)) {
            filtros.append(" AND ru.codr IS NOT NULL");
        } else if ("NO_ASIGNADOS".equals(asignacion)) {
            filtros.append(" AND ru.codr IS NULL");
        }
    }

    private <T> List<T> consultar(
            String sql,
            List<Object> parametros,
            RowMapper<T> mapper) {

        return jdbcTemplate.query(sql, statement -> {
            for (int indice = 0; indice < parametros.size(); indice++) {
                statement.setObject(indice + 1, parametros.get(indice));
            }
        }, mapper);
    }
}
