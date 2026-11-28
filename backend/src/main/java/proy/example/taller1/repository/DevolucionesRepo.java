package proy.example.taller1.repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.PrestamoDetalleDTO;
import proy.example.taller1.model.dto.PrestamoResumenDTO;

@Repository
@RequiredArgsConstructor
public class DevolucionesRepo {

    private static final String FROM_PRESTAMOS = """
            FROM mprestamo mp
            JOIN datos d ON d.ci = mp.ci
            JOIN personas p ON p.codper = d.codper
            """;

    private static final String COLUMNAS_PRESTAMO = """
            SELECT mp.codp,
                   mp.fecha,
                   concat_ws(', ',
                       nullif(trim(concat_ws(' ', p.ap, p.am)), ''),
                       nullif(trim(p.nombre), '')
                   ) AS estudiante,
                   mp.fini,
                   mp.ffin,
                   mp.tipopres,
                   mp.estado,
                   EXISTS (
                       SELECT 1
                       FROM dprestamo dp
                       WHERE dp.codp = mp.codp AND dp.estado = 1
                   ) AS tiene_pendiente
            """;

    private static final String COLUMNAS_DETALLE = """
            SELECT dp.codinv,
                   coalesce(t.titulo, 'Texto no disponible') AS titulo_ejemplar,
                   dp.estado
            FROM dprestamo dp
            LEFT JOIN ejemplares e ON e.codinv = dp.codinv
            LEFT JOIN textos t ON t.codt = e.codt
            """;

    private static final RowMapper<PrestamoResumenDTO> MAPPER_PRESTAMO =
            (rs, rowNum) -> new PrestamoResumenDTO(
                    rs.getInt("codp"),
                    rs.getObject("fecha", LocalDate.class),
                    rs.getString("estudiante"),
                    rs.getObject("fini", LocalDate.class),
                    rs.getObject("ffin", LocalDate.class),
                    rs.getInt("tipopres"),
                    rs.getInt("estado"),
                    rs.getBoolean("tiene_pendiente")
            );

    private static final RowMapper<PrestamoDetalleDTO> MAPPER_DETALLE =
            (rs, rowNum) -> new PrestamoDetalleDTO(
                    rs.getInt("codinv"),
                    rs.getString("titulo_ejemplar"),
                    rs.getInt("estado")
            );

    private final JdbcTemplate jdbcTemplate;

    public List<PrestamoResumenDTO> buscar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer codp,
            String clasificacion,
            int limite,
            long desplazamiento) {

        List<Object> parametros = new ArrayList<>();
        String filtros = construirFiltros(
                fechaInicio,
                fechaFin,
                estudiante,
                codp,
                clasificacion,
                parametros
        );

        String sql = COLUMNAS_PRESTAMO
                + FROM_PRESTAMOS
                + filtros
                + " ORDER BY mp.codp DESC LIMIT ? OFFSET ?";
        parametros.add(limite);
        parametros.add(desplazamiento);

        return consultar(sql, parametros, MAPPER_PRESTAMO);
    }

    public long contar(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer codp,
            String clasificacion) {

        List<Object> parametros = new ArrayList<>();
        String filtros = construirFiltros(
                fechaInicio,
                fechaFin,
                estudiante,
                codp,
                clasificacion,
                parametros
        );

        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) " + FROM_PRESTAMOS + filtros,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public List<PrestamoDetalleDTO> buscarDetalle(
            int codp,
            int limite,
            long desplazamiento) {

        return jdbcTemplate.query(
                COLUMNAS_DETALLE
                        + " WHERE dp.codp = ? ORDER BY dp.codinv LIMIT ? OFFSET ?",
                MAPPER_DETALLE,
                codp,
                limite,
                desplazamiento
        );
    }

    public long contarDetalle(int codp) {
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM dprestamo WHERE codp = ?",
                Long.class,
                codp
        );
        return total == null ? 0 : total;
    }

    public Optional<Integer> bloquearYObtenerEstadoPrestamo(int codp) {
        List<Integer> estados = jdbcTemplate.query(
                "SELECT estado FROM mprestamo WHERE codp = ? FOR UPDATE",
                (rs, rowNum) -> rs.getInt("estado"),
                codp
        );
        return estados.stream().findFirst();
    }

    public Optional<Integer> obtenerEstadoPrestamo(int codp) {
        List<Integer> estados = jdbcTemplate.query(
                "SELECT estado FROM mprestamo WHERE codp = ?",
                (rs, rowNum) -> rs.getInt("estado"),
                codp
        );
        return estados.stream().findFirst();
    }

    public int crearCabecera(LocalDate fecha, String login, int codp) {
        Integer codd = jdbcTemplate.queryForObject(
                """
                INSERT INTO mdevol (fecha, estado, login, codp)
                VALUES (?, 1, ?, ?)
                RETURNING codd
                """,
                Integer.class,
                fecha,
                login,
                codp
        );

        if (codd == null) {
            throw new IllegalStateException(
                    "No se pudo obtener el código de la devolución registrada"
            );
        }
        return codd;
    }

    public int marcarEjemplarDevuelto(int codp, int codinv) {
        return jdbcTemplate.update(
                """
                UPDATE dprestamo
                SET estado = 0
                WHERE codp = ? AND codinv = ? AND estado = 1
                """,
                codp,
                codinv
        );
    }

    public int liberarEjemplar(int codinv) {
        return jdbcTemplate.update(
                """
                UPDATE ejemplares
                SET disponible = 1
                WHERE codinv = ? AND disponible = 0
                """,
                codinv
        );
    }

    public void agregarDetalleDevolucion(int codd, int codinv) {
        jdbcTemplate.update(
                "INSERT INTO ddevol (codd, codinv) VALUES (?, ?)",
                codd,
                codinv
        );
    }

    private String construirFiltros(
            LocalDate fechaInicio,
            LocalDate fechaFin,
            String estudiante,
            Integer codp,
            String clasificacion,
            List<Object> parametros) {

        StringBuilder filtros = new StringBuilder(" WHERE 1 = 1");

        if (fechaInicio != null) {
            filtros.append(" AND mp.fini >= ?");
            parametros.add(fechaInicio);
        }
        if (fechaFin != null) {
            filtros.append(" AND mp.ffin <= ?");
            parametros.add(fechaFin);
        }
        if (estudiante != null && !estudiante.isBlank()) {
            filtros.append("""
                     AND lower(unaccent(concat_ws(' ', p.nombre, p.ap, p.am)))
                         LIKE lower(unaccent(?))
                    """);
            parametros.add("%" + estudiante.trim() + "%");
        }
        if (codp != null) {
            filtros.append(" AND mp.codp = ?");
            parametros.add(codp);
        }
        if ("PRESTADOS".equals(clasificacion)) {
            filtros.append("""
                     AND EXISTS (
                         SELECT 1 FROM dprestamo dp
                         WHERE dp.codp = mp.codp AND dp.estado = 1
                     )
                    """);
        } else if ("DEVUELTOS".equals(clasificacion)) {
            filtros.append("""
                     AND EXISTS (
                         SELECT 1 FROM dprestamo dp
                         WHERE dp.codp = mp.codp
                     )
                     AND NOT EXISTS (
                         SELECT 1 FROM dprestamo dp
                         WHERE dp.codp = mp.codp AND dp.estado = 1
                     )
                    """);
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
}
