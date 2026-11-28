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
import proy.example.taller1.model.dto.PrestamoComprobanteDTO;
import proy.example.taller1.model.dto.EjemplarPrestamoOpcionDTO;
import proy.example.taller1.model.dto.EstudiantePrestamoOpcionDTO;

@Repository
@RequiredArgsConstructor
public class PrestamosRepo {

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

    public List<EstudiantePrestamoOpcionDTO> listarEstudiantesElegibles() {
        return jdbcTemplate.query(
                """
                SELECT d.ci, p.nombre, p.ap, p.am
                FROM datos d
                JOIN personas p ON p.codper = d.codper
                WHERE d.ci > 0
                  AND p.tipoper = 'P'
                  AND p.estado = 1
                ORDER BY p.ap NULLS LAST, p.am NULLS LAST, p.nombre, d.ci
                """,
                (rs, rowNum) -> new EstudiantePrestamoOpcionDTO(
                        rs.getInt("ci"),
                        rs.getString("nombre"),
                        rs.getString("ap"),
                        rs.getString("am")
                )
        );
    }

    public List<EjemplarPrestamoOpcionDTO> listarEjemplaresDisponibles() {
        return jdbcTemplate.query(
                """
                SELECT e.codinv, t.titulo
                FROM ejemplares e
                JOIN textos t ON t.codt = e.codt
                WHERE e.estado = 1
                  AND e.disponible = 1
                  AND t.estado = 1
                ORDER BY e.codinv
                """,
                (rs, rowNum) -> new EjemplarPrestamoOpcionDTO(
                        rs.getInt("codinv"),
                        rs.getString("titulo")
                )
        );
    }

    public boolean existeEstudianteElegible(int ci) {
        Boolean existe = jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM datos d
                    JOIN personas p ON p.codper = d.codper
                    WHERE d.ci = ?
                      AND d.ci > 0
                      AND p.tipoper = 'P'
                      AND p.estado = 1
                )
                """,
                Boolean.class,
                ci
        );
        return Boolean.TRUE.equals(existe);
    }

    public int ocuparEjemplarSiDisponible(int codinv) {
        return jdbcTemplate.update(
                """
                UPDATE ejemplares e
                SET disponible = 0
                FROM textos t
                WHERE e.codinv = ?
                  AND e.codt = t.codt
                  AND e.estado = 1
                  AND e.disponible = 1
                  AND t.estado = 1
                """,
                codinv
        );
    }

    public int crearCabecera(
            LocalDate fecha,
            LocalDate fini,
            LocalDate ffin,
            int tipoPres,
            int ci,
            String login) {

        Integer codp = jdbcTemplate.queryForObject(
                """
                INSERT INTO mprestamo
                    (fecha, fini, ffin, tipopres, estado, ci, login)
                VALUES (?, ?, ?, ?, 1, ?, ?)
                RETURNING codp
                """,
                Integer.class,
                fecha,
                fini,
                ffin,
                tipoPres,
                ci,
                login
        );

        if (codp == null) {
            throw new IllegalStateException(
                    "No se pudo obtener el código del préstamo registrado"
            );
        }
        return codp;
    }

    public void agregarDetalle(int codp, int codinv) {
        jdbcTemplate.update(
                """
                INSERT INTO dprestamo (codp, codinv, estado)
                VALUES (?, ?, 1)
                """,
                codp,
                codinv
        );
    }

    public List<PrestamoResumenDTO> buscar(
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

        String sql = COLUMNAS_PRESTAMO
                + FROM_PRESTAMOS
                + filtros
                + " ORDER BY mp.codp DESC LIMIT ? OFFSET ?";

        parametros.add(limite);
        parametros.add(desplazamiento);

        return consultar(sql, parametros, MAPPER_PRESTAMO);
    }

    public List<PrestamoResumenDTO> buscarPrestamosDelUsuario(String login) {
        String sql = COLUMNAS_PRESTAMO
                + FROM_PRESTAMOS
                + " WHERE EXISTS (SELECT 1 FROM usuarios u"
                + " WHERE u.codper = p.codper AND u.login = ?)"
                + " ORDER BY mp.codp DESC";

        return jdbcTemplate.query(sql, MAPPER_PRESTAMO, login);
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
                "SELECT count(*) " + FROM_PRESTAMOS + filtros,
                Long.class,
                parametros.toArray()
        );
        return total == null ? 0 : total;
    }

    public boolean existe(int codp) {
        Boolean encontrado = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM mprestamo WHERE codp = ?)",
                Boolean.class,
                codp
        );
        return Boolean.TRUE.equals(encontrado);
    }

    public boolean estaDadoDeBaja(int codp) {
        Boolean dadoDeBaja = jdbcTemplate.queryForObject(
                "SELECT estado = 0 FROM mprestamo WHERE codp = ?",
                Boolean.class,
                codp
        );
        return Boolean.TRUE.equals(dadoDeBaja);
    }

    public Optional<PrestamoComprobanteDTO> buscarComprobante(int codp) {
        String sql = """
                SELECT mp.codp,
                       mp.fecha,
                       concat_ws(', ',
                           nullif(trim(concat_ws(' ', p.ap, p.am)), ''),
                           nullif(trim(p.nombre), '')
                       ) AS estudiante,
                       mp.fini,
                       mp.ffin,
                       mp.tipopres,
                       mp.estado
                FROM mprestamo mp
                JOIN datos d ON d.ci = mp.ci
                JOIN personas p ON p.codper = d.codper
                WHERE mp.codp = ?
                """;

        List<PrestamoComprobanteDTO> resultados = jdbcTemplate.query(
                sql,
                (rs, rowNum) -> new PrestamoComprobanteDTO(
                        rs.getInt("codp"),
                        rs.getObject("fecha", LocalDate.class),
                        rs.getString("estudiante"),
                        rs.getObject("fini", LocalDate.class),
                        rs.getObject("ffin", LocalDate.class),
                        rs.getInt("tipopres"),
                        rs.getInt("estado"),
                        List.of()
                ),
                codp
        );

        if (resultados.isEmpty()) {
            return Optional.empty();
        }

        PrestamoComprobanteDTO cabecera = resultados.getFirst();
        return Optional.of(new PrestamoComprobanteDTO(
                cabecera.codp(),
                cabecera.fecha(),
                cabecera.estudiante(),
                cabecera.fini(),
                cabecera.ffin(),
                cabecera.tipoPres(),
                cabecera.estado(),
                buscarDetalleCompleto(codp)
        ));
    }

    public List<PrestamoDetalleDTO> buscarDetalle(
            int codp,
            int limite,
            long desplazamiento) {

        String sql = COLUMNAS_DETALLE
                + " WHERE dp.codp = ? ORDER BY dp.codinv LIMIT ? OFFSET ?";

        return jdbcTemplate.query(
                sql,
                MAPPER_DETALLE,
                codp,
                limite,
                desplazamiento
        );
    }

    public List<PrestamoDetalleDTO> buscarDetalleCompleto(int codp) {
        return jdbcTemplate.query(
                COLUMNAS_DETALLE + " WHERE dp.codp = ? ORDER BY dp.codinv",
                MAPPER_DETALLE,
                codp
        );
    }

    public boolean perteneceAlUsuario(int codp, String login) {
        Boolean pertenece = jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1
                    FROM mprestamo mp
                    JOIN datos d ON d.ci = mp.ci
                    WHERE mp.codp = ?
                      AND EXISTS (
                          SELECT 1 FROM usuarios u
                          WHERE u.codper = d.codper AND u.login = ?
                      )
                )
                """,
                Boolean.class,
                codp,
                login
        );
        return Boolean.TRUE.equals(pertenece);
    }

    public List<PrestamoDetalleDTO> buscarDetalleDelUsuario(
            int codp,
            String login) {

        String sql = COLUMNAS_DETALLE
                + " JOIN mprestamo mp ON mp.codp = dp.codp"
                + " JOIN datos d ON d.ci = mp.ci"
                + " WHERE mp.codp = ? AND EXISTS ("
                + " SELECT 1 FROM usuarios u"
                + " WHERE u.codper = d.codper AND u.login = ?)"
                + " ORDER BY dp.codinv";

        return jdbcTemplate.query(sql, MAPPER_DETALLE, codp, login);
    }

    public long contarDetalle(int codp) {
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM dprestamo WHERE codp = ?",
                Long.class,
                codp
        );
        return total == null ? 0 : total;
    }

    public boolean tienePendientes(int codp) {
        Boolean encontrado = jdbcTemplate.queryForObject(
                """
                SELECT EXISTS (
                    SELECT 1 FROM dprestamo
                    WHERE codp = ? AND estado = 1
                )
                """,
                Boolean.class,
                codp
        );
        return Boolean.TRUE.equals(encontrado);
    }

    public int darDeBajaSiNoTienePendientes(int codp) {
        return jdbcTemplate.update(
                """
                UPDATE mprestamo mp
                SET estado = 0
                WHERE mp.codp = ?
                  AND mp.estado = 1
                  AND NOT EXISTS (
                      SELECT 1 FROM dprestamo dp
                      WHERE dp.codp = mp.codp AND dp.estado = 1
                  )
                """,
                codp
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
        if (estado != null) {
            filtros.append(" AND mp.estado = ?");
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
}
