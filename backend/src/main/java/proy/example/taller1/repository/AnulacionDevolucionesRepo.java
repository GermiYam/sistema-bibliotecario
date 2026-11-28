package proy.example.taller1.repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.AnulacionDevolucionDetalleDTO;
import proy.example.taller1.model.dto.AnulacionDevolucionResumenDTO;

@Repository
@RequiredArgsConstructor
public class AnulacionDevolucionesRepo {

    private static final String FROM_DEVOLUCIONES = """
            FROM mdevol md
            JOIN mprestamo mp ON mp.codp = md.codp
            JOIN datos d ON d.ci = mp.ci
            JOIN personas p ON p.codper = d.codper
            """;

    private static final String COLUMNAS_DEVOLUCION = """
            SELECT md.codd,
                   md.fecha,
                   concat_ws(', ',
                       nullif(trim(concat_ws(' ', p.ap, p.am)), ''),
                       nullif(trim(p.nombre), '')
                   ) AS estudiante,
                   mp.codp,
                   md.estado,
                   EXISTS (
                       SELECT 1
                       FROM ddevol dd
                       JOIN dprestamo dp_posterior
                         ON dp_posterior.codinv = dd.codinv
                       WHERE dd.codd = md.codd
                         AND dp_posterior.codp > mp.codp
                   ) AS tiene_prestamo_posterior
            """;

    private static final RowMapper<AnulacionDevolucionResumenDTO> MAPPER_DEVOLUCION =
            (rs, rowNum) -> new AnulacionDevolucionResumenDTO(
                    rs.getInt("codd"),
                    rs.getObject("fecha", LocalDate.class),
                    rs.getString("estudiante"),
                    rs.getInt("codp"),
                    rs.getInt("estado"),
                    rs.getBoolean("tiene_prestamo_posterior")
            );

    private static final RowMapper<AnulacionDevolucionDetalleDTO> MAPPER_DETALLE =
            (rs, rowNum) -> new AnulacionDevolucionDetalleDTO(
                    rs.getInt("codinv"),
                    rs.getString("titulo_ejemplar")
            );

    private final JdbcTemplate jdbcTemplate;

    public List<AnulacionDevolucionResumenDTO> buscar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer estado,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        String filtros = construirFiltros(
                fechaInicio,
                fechaFin,
                estudiante,
                estado,
                parametros
        );

        String sql = COLUMNAS_DEVOLUCION
                + FROM_DEVOLUCIONES
                + filtros
                + " ORDER BY md.codd DESC LIMIT ? OFFSET ?";
        parametros.add(limite);
        parametros.add(desplazamiento);

        return consultar(sql, parametros, MAPPER_DEVOLUCION);
    }

    public long contar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer estado) {

        List<Object> parametros = new ArrayList<>();
        String filtros = construirFiltros(
                fechaInicio,
                fechaFin,
                estudiante,
                estado,
                parametros
        );

        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) " + FROM_DEVOLUCIONES + filtros,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public List<AnulacionDevolucionDetalleDTO> buscarDetalle(
            int codd,
            int limite,
            long desplazamiento) {

        return jdbcTemplate.query(
                """
                SELECT dd.codinv,
                       coalesce(t.titulo, 'Texto no disponible') AS titulo_ejemplar
                FROM ddevol dd
                LEFT JOIN ejemplares e ON e.codinv = dd.codinv
                LEFT JOIN textos t ON t.codt = e.codt
                WHERE dd.codd = ?
                ORDER BY dd.codinv
                LIMIT ? OFFSET ?
                """,
                MAPPER_DETALLE,
                codd,
                limite,
                desplazamiento
        );
    }

    public long contarDetalle(int codd) {
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM ddevol WHERE codd = ?",
                Long.class,
                codd
        );
        return total == null ? 0 : total;
    }

    public Optional<CabeceraDevolucion> buscarCabecera(int codd) {
        List<CabeceraDevolucion> cabeceras = jdbcTemplate.query(
                """
                SELECT md.codd, md.codp, md.estado,
                       mp.estado AS estado_prestamo
                FROM mdevol md
                JOIN mprestamo mp ON mp.codp = md.codp
                WHERE md.codd = ?
                """,
                (rs, rowNum) -> new CabeceraDevolucion(
                        rs.getInt("codd"),
                        rs.getInt("codp"),
                        rs.getInt("estado"),
                        rs.getInt("estado_prestamo")
                ),
                codd
        );
        return cabeceras.stream().findFirst();
    }

    public Optional<CabeceraDevolucion> bloquearCabecera(int codd) {
        List<CabeceraDevolucion> cabeceras = jdbcTemplate.query(
                """
                SELECT md.codd, md.codp, md.estado,
                       mp.estado AS estado_prestamo
                FROM mdevol md
                JOIN mprestamo mp ON mp.codp = md.codp
                WHERE md.codd = ?
                FOR UPDATE OF md, mp
                """,
                (rs, rowNum) -> new CabeceraDevolucion(
                        rs.getInt("codd"),
                        rs.getInt("codp"),
                        rs.getInt("estado"),
                        rs.getInt("estado_prestamo")
                ),
                codd
        );
        return cabeceras.stream().findFirst();
    }

    public List<Integer> listarCodigosEjemplares(int codd) {
        return jdbcTemplate.query(
                "SELECT codinv FROM ddevol WHERE codd = ? ORDER BY codinv",
                (rs, rowNum) -> rs.getInt("codinv"),
                codd
        );
    }

    public boolean bloquearEjemplarLibre(int codinv) {
        List<Boolean> estados = jdbcTemplate.query(
                """
                SELECT estado = 1 AND disponible = 1 AS libre_activo
                FROM ejemplares
                WHERE codinv = ?
                FOR UPDATE
                """,
                (rs, rowNum) -> rs.getBoolean("libre_activo"),
                codinv
        );
        return !estados.isEmpty() && estados.getFirst();
    }

    public Optional<Integer> buscarEjemplarConPrestamoPosterior(
            int codd,
            int codp) {

        List<Integer> codigos = jdbcTemplate.query(
                """
                SELECT dd.codinv
                FROM ddevol dd
                JOIN dprestamo dp_posterior
                  ON dp_posterior.codinv = dd.codinv
                WHERE dd.codd = ?
                  AND dp_posterior.codp > ?
                ORDER BY dd.codinv
                LIMIT 1
                """,
                (rs, rowNum) -> rs.getInt("codinv"),
                codd,
                codp
        );
        return codigos.stream().findFirst();
    }

    public int marcarEjemplarPendiente(int codp, int codinv) {
        return jdbcTemplate.update(
                """
                UPDATE dprestamo
                SET estado = 1
                WHERE codp = ? AND codinv = ? AND estado = 0
                """,
                codp,
                codinv
        );
    }

    public int ocuparEjemplar(int codinv) {
        return jdbcTemplate.update(
                """
                UPDATE ejemplares
                SET disponible = 0
                WHERE codinv = ? AND estado = 1 AND disponible = 1
                """,
                codinv
        );
    }

    public int reactivarPrestamo(int codp) {
        return jdbcTemplate.update(
                "UPDATE mprestamo SET estado = 1 WHERE codp = ? AND estado = 0",
                codp
        );
    }

    public int anularDevolucion(int codd) {
        return jdbcTemplate.update(
                "UPDATE mdevol SET estado = 0 WHERE codd = ? AND estado = 1",
                codd
        );
    }

    private String construirFiltros(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer estado,
            List<Object> parametros) {

        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");
        if (fechaInicio != null) {
            filtros.append(" AND md.fecha >= ?");
            parametros.add(fechaInicio);
        }
        if (fechaFin != null) {
            filtros.append(" AND md.fecha <= ?");
            parametros.add(fechaFin);
        }
        if (estudiante != null && !estudiante.isBlank()) {
            filtros.append("""
                     AND lower(unaccent(concat_ws(' ', p.nombre, p.ap, p.am)))
                         LIKE lower(unaccent(?))
                    """);
            parametros.add("%" + estudiante.trim() + "%");
        }
        if (estado != null) {
            filtros.append(" AND md.estado = ?");
            parametros.add(estado);
        }
        return filtros.toString();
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

    public record CabeceraDevolucion(
            int codd,
            int codp,
            int estado,
            int estadoPrestamo) {
    }
}
