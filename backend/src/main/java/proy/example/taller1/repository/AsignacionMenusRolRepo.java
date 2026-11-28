package proy.example.taller1.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.MenuAsignacionRolDTO;
import proy.example.taller1.model.dto.RolAsignacionMenuDTO;

@Repository
@RequiredArgsConstructor
public class AsignacionMenusRolRepo {

    private static final RowMapper<RolAsignacionMenuDTO> MAPPER_ROL =
            (rs, rowNum) -> new RolAsignacionMenuDTO(
                    rs.getInt("codr"),
                    rs.getString("nombre")
            );

    private static final RowMapper<MenuAsignacionRolDTO> MAPPER_MENU =
            (rs, rowNum) -> new MenuAsignacionRolDTO(
                    rs.getInt("codm"),
                    rs.getString("nombre"),
                    rs.getBoolean("asignado")
            );

    private final JdbcTemplate jdbcTemplate;

    public List<RolAsignacionMenuDTO> buscarRoles(
            String nombre,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        String filtro = construirFiltroNombre("r.nombre", nombre, parametros);
        parametros.add(limite);
        parametros.add(desplazamiento);
        return consultar(
                "SELECT r.codr, r.nombre FROM roles r WHERE 1 = 1"
                        + filtro + " ORDER BY r.codr LIMIT ? OFFSET ?",
                parametros,
                MAPPER_ROL
        );
    }

    public long contarRoles(String nombre) {
        List<Object> parametros = new ArrayList<>();
        String filtro = construirFiltroNombre("r.nombre", nombre, parametros);
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM roles r WHERE 1 = 1" + filtro,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public List<MenuAsignacionRolDTO> buscarMenus(
            int codr,
            String nombre,
            String asignacion,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        parametros.add(codr);
        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        agregarFiltroNombre("m.nombre", nombre, filtros, parametros);
        agregarFiltroAsignacion(asignacion, filtros);
        parametros.add(limite);
        parametros.add(desplazamiento);

        String sql = """
                SELECT m.codm, m.nombre, (rm.codm IS NOT NULL) AS asignado
                FROM menus m
                LEFT JOIN rolme rm ON rm.codm = m.codm AND rm.codr = ?
                """ + filtros + " ORDER BY m.codm LIMIT ? OFFSET ?";
        return consultar(sql, parametros, MAPPER_MENU);
    }

    public long contarMenus(int codr, String nombre, String asignacion) {
        List<Object> parametros = new ArrayList<>();
        parametros.add(codr);
        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        agregarFiltroNombre("m.nombre", nombre, filtros, parametros);
        agregarFiltroAsignacion(asignacion, filtros);

        Long total = jdbcTemplate.queryForObject(
                """
                SELECT count(*)
                FROM menus m
                LEFT JOIN rolme rm ON rm.codm = m.codm AND rm.codr = ?
                """ + filtros,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public boolean existeRol(int codr) {
        Boolean existe = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM roles WHERE codr = ?)",
                Boolean.class,
                codr
        );
        return Boolean.TRUE.equals(existe);
    }

    public boolean existeMenu(int codm) {
        Boolean existe = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM menus WHERE codm = ?)",
                Boolean.class,
                codm
        );
        return Boolean.TRUE.equals(existe);
    }

    public void asignar(int codr, int codm) {
        jdbcTemplate.update(
                """
                INSERT INTO rolme (codr, codm)
                SELECT ?, ?
                WHERE EXISTS (SELECT 1 FROM roles WHERE codr = ?)
                  AND EXISTS (SELECT 1 FROM menus WHERE codm = ?)
                ON CONFLICT (codr, codm) DO NOTHING
                """,
                codr,
                codm,
                codr,
                codm
        );
    }

    public void quitar(int codr, int codm) {
        jdbcTemplate.update(
                "DELETE FROM rolme WHERE codr = ? AND codm = ?",
                codr,
                codm
        );
    }

    private String construirFiltroNombre(
            String columna,
            String nombre,
            List<Object> parametros) {

        if (nombre == null || nombre.isBlank()) return "";
        parametros.add("%" + nombre.trim() + "%");
        return " AND lower(unaccent(" + columna
                + ")) LIKE lower(unaccent(?))";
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
            filtros.append(" AND rm.codm IS NOT NULL");
        } else if ("NO_ASIGNADOS".equals(asignacion)) {
            filtros.append(" AND rm.codm IS NULL");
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
