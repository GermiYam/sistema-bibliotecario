package proy.example.taller1.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.MenuAsignacionProcesoDTO;
import proy.example.taller1.model.dto.ProcesoAsignacionMenuDTO;

@Repository
@RequiredArgsConstructor
public class AsignacionProcesosRepo {

    private static final RowMapper<MenuAsignacionProcesoDTO> MAPPER_MENU =
            (rs, rowNum) -> new MenuAsignacionProcesoDTO(
                    rs.getInt("codm"),
                    rs.getString("nombre")
            );

    private static final RowMapper<ProcesoAsignacionMenuDTO> MAPPER_PROCESO =
            (rs, rowNum) -> new ProcesoAsignacionMenuDTO(
                    rs.getInt("codp"),
                    rs.getString("nombre"),
                    rs.getBoolean("asignado")
            );

    private final JdbcTemplate jdbcTemplate;

    public List<MenuAsignacionProcesoDTO> buscarMenus(
            String nombre,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        String filtro = construirFiltroNombre("m.nombre", nombre, parametros);
        parametros.add(limite);
        parametros.add(desplazamiento);

        return consultar(
                "SELECT m.codm, m.nombre FROM menus m "
                        + "WHERE 1 = 1" + filtro
                        + " ORDER BY m.codm LIMIT ? OFFSET ?",
                parametros,
                MAPPER_MENU
        );
    }

    public long contarMenus(String nombre) {
        List<Object> parametros = new ArrayList<>();
        String filtro = construirFiltroNombre("m.nombre", nombre, parametros);
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM menus m WHERE 1 = 1" + filtro,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public List<ProcesoAsignacionMenuDTO> buscarProcesos(
            int codm,
            String nombre,
            String asignacion,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        parametros.add(codm);
        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        agregarFiltroNombre("p.nombre", nombre, filtros, parametros);
        agregarFiltroAsignacion(asignacion, filtros);
        parametros.add(limite);
        parametros.add(desplazamiento);

        String sql = """
                SELECT p.codp, p.nombre, (mp.codp IS NOT NULL) AS asignado
                FROM procesos p
                LEFT JOIN mepro mp ON mp.codp = p.codp AND mp.codm = ?
                """ + filtros + " ORDER BY p.codp LIMIT ? OFFSET ?";

        return consultar(sql, parametros, MAPPER_PROCESO);
    }

    public long contarProcesos(int codm, String nombre, String asignacion) {
        List<Object> parametros = new ArrayList<>();
        parametros.add(codm);
        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        agregarFiltroNombre("p.nombre", nombre, filtros, parametros);
        agregarFiltroAsignacion(asignacion, filtros);

        Long total = jdbcTemplate.queryForObject(
                """
                SELECT count(*)
                FROM procesos p
                LEFT JOIN mepro mp ON mp.codp = p.codp AND mp.codm = ?
                """ + filtros,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public boolean existeMenu(int codm) {
        Boolean existe = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM menus WHERE codm = ?)",
                Boolean.class,
                codm
        );
        return Boolean.TRUE.equals(existe);
    }

    public boolean existeProceso(int codp) {
        Boolean existe = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM procesos WHERE codp = ?)",
                Boolean.class,
                codp
        );
        return Boolean.TRUE.equals(existe);
    }

    public void asignar(int codm, int codp) {
        jdbcTemplate.update(
                """
                INSERT INTO mepro (codm, codp)
                SELECT ?, ?
                WHERE EXISTS (
                    SELECT 1 FROM menus WHERE codm = ?
                )
                  AND EXISTS (
                    SELECT 1 FROM procesos WHERE codp = ?
                )
                ON CONFLICT (codm, codp) DO NOTHING
                """,
                codm,
                codp,
                codm,
                codp
        );
    }

    public void quitar(int codm, int codp) {
        jdbcTemplate.update(
                "DELETE FROM mepro WHERE codm = ? AND codp = ?",
                codm,
                codp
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
            filtros.append(" AND mp.codp IS NOT NULL");
        } else if ("NO_ASIGNADOS".equals(asignacion)) {
            filtros.append(" AND mp.codp IS NULL");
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
