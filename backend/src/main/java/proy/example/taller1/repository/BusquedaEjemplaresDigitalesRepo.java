package proy.example.taller1.repository;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;
import proy.example.taller1.model.dto.DocumentoDigitalFilaDTO;
import proy.example.taller1.model.dto.EjemplarBusquedaFilaDTO;

@Repository
@RequiredArgsConstructor
public class BusquedaEjemplaresDigitalesRepo {

    private static final RowMapper<EjemplarBusquedaFilaDTO> MAPPER_RESULTADO =
            (rs, rowNum) -> new EjemplarBusquedaFilaDTO(
                    rs.getInt("codt"),
                    rs.getString("titulo"),
                    rs.getString("autores"),
                    rs.getString("editorial"),
                    rs.getObject("fecha_publicacion", java.time.LocalDate.class),
                    rs.getString("area"),
                    rs.getString("tipos"),
                    rs.getInt("ejemplares_fisicos"),
                    rs.getInt("ejemplares_fisicos_disponibles")
            );

    private static final RowMapper<DocumentoDigitalFilaDTO> MAPPER_DOCUMENTO =
            (rs, rowNum) -> new DocumentoDigitalFilaDTO(
                    rs.getInt("codt"),
                    rs.getInt("codtipo"),
                    rs.getString("tipo"),
                    rs.getString("nombre_archivo")
            );

    private final JdbcTemplate jdbcTemplate;

    public List<EjemplarBusquedaFilaDTO> buscar(
            String titulo,
            String autor,
            Integer coda,
            Integer code,
            Integer codtipo,
            int limite,
            long desplazamiento) {

        Filtros filtros = construirFiltros(titulo, autor, coda, code, codtipo);
        List<Object> parametros = new ArrayList<>(filtros.parametros());
        parametros.add(limite);
        parametros.add(desplazamiento);

        String sql = """
                SELECT t.codt,
                       t.titulo,
                       t.fechapub AS fecha_publicacion,
                       ed.nombre AS editorial,
                       ar.nombre AS area,
                       COALESCE((
                           SELECT string_agg(aut.nombre_completo, ', ' ORDER BY aut.nombre_completo)
                           FROM (
                               SELECT DISTINCT trim(concat_ws(' ', a.nombre, a.ap, a.am)) AS nombre_completo
                               FROM escriben es
                               JOIN autores a ON a.coda = es.coda
                               WHERE es.codt = t.codt
                           ) aut
                           WHERE aut.nombre_completo <> ''
                       ), '') AS autores,
                       COALESCE((
                           SELECT string_agg(tipo.nombre, ', ' ORDER BY tipo.nombre)
                           FROM (
                               SELECT DISTINCT ti.nombre
                               FROM tipotex tt
                               JOIN tipos ti ON ti.codtipo = tt.codtipo
                               WHERE tt.codt = t.codt AND ti.estado = 1 AND ti.sw = 1
                           ) tipo
                       ), '') AS tipos,
                       (
                           SELECT count(*)::int
                           FROM ejemplares e
                           WHERE e.codt = t.codt AND e.estado = 1
                       ) AS ejemplares_fisicos,
                       (
                           SELECT count(*)::int
                           FROM ejemplares e
                           WHERE e.codt = t.codt AND e.estado = 1 AND e.disponible = 1
                       ) AS ejemplares_fisicos_disponibles
                FROM textos t
                JOIN editoriales ed ON ed.code = t.code
                JOIN areas ar ON ar.coda = t.coda
                """ + filtros.sql()
                + " ORDER BY lower(t.titulo), t.codt LIMIT ? OFFSET ?";

        return consultar(sql, parametros, MAPPER_RESULTADO);
    }

    public long contar(
            String titulo,
            String autor,
            Integer coda,
            Integer code,
            Integer codtipo) {

        Filtros filtros = construirFiltros(titulo, autor, coda, code, codtipo);
        Long total = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM textos t" + filtros.sql(),
                Long.class,
                filtros.parametros().toArray()
        );
        return total == null ? 0 : total;
    }

    public List<DocumentoDigitalFilaDTO> buscarDocumentos(List<Integer> codigosTexto) {
        if (codigosTexto == null || codigosTexto.isEmpty()) return List.of();

        String marcas = String.join(", ", java.util.Collections.nCopies(codigosTexto.size(), "?"));
        String sql = """
                SELECT tt.codt, ti.codtipo, ti.nombre AS tipo, tt.docum AS nombre_archivo
                FROM tipotex tt
                JOIN tipos ti ON ti.codtipo = tt.codtipo
                JOIN textos t ON t.codt = tt.codt
                WHERE tt.codt IN (%s)
                  AND t.estado = 1
                  AND ti.estado = 1
                  AND ti.sw = 1
                  AND nullif(trim(tt.docum), '') IS NOT NULL
                ORDER BY tt.codt, ti.nombre
                """.formatted(marcas);
        return jdbcTemplate.query(sql, statement -> {
            for (int indice = 0; indice < codigosTexto.size(); indice++) {
                statement.setInt(indice + 1, codigosTexto.get(indice));
            }
        }, MAPPER_DOCUMENTO);
    }

    public Optional<String> buscarDocumentoDigital(int codt, int codtipo) {
        List<String> archivos = jdbcTemplate.query(
                """
                SELECT tt.docum
                FROM tipotex tt
                JOIN tipos ti ON ti.codtipo = tt.codtipo
                JOIN textos t ON t.codt = tt.codt
                WHERE tt.codt = ? AND tt.codtipo = ?
                  AND t.estado = 1 AND ti.estado = 1 AND ti.sw = 1
                  AND nullif(trim(tt.docum), '') IS NOT NULL
                """,
                (rs, rowNum) -> rs.getString("docum"),
                codt,
                codtipo
        );
        return archivos.stream().findFirst();
    }

    private Filtros construirFiltros(
            String titulo,
            String autor,
            Integer coda,
            Integer code,
            Integer codtipo) {

        StringBuilder sql = new StringBuilder("""
                 WHERE t.estado = 1
                   AND EXISTS (
                       SELECT 1
                       FROM tipotex tt
                       JOIN tipos ti ON ti.codtipo = tt.codtipo
                       WHERE tt.codt = t.codt
                         AND ti.estado = 1
                         AND ti.sw = 1
                         AND nullif(trim(tt.docum), '') IS NOT NULL
                   )
                """);
        List<Object> parametros = new ArrayList<>();

        agregarFiltroTexto("t.titulo", titulo, sql, parametros);
        if (autor != null && !autor.isBlank()) {
            sql.append("""
                     AND EXISTS (
                         SELECT 1
                         FROM escriben es
                         JOIN autores a ON a.coda = es.coda
                         WHERE es.codt = t.codt
                           AND lower(unaccent(concat_ws(' ', a.nombre, a.ap, a.am)))
                               LIKE lower(unaccent(?))
                     )
                    """);
            parametros.add("%" + autor.trim() + "%");
        }
        agregarFiltroCodigo("t.coda", coda, sql, parametros);
        agregarFiltroCodigo("t.code", code, sql, parametros);
        if (codtipo != null) {
            sql.append("""
                     AND EXISTS (
                         SELECT 1 FROM tipotex tt
                         JOIN tipos ti ON ti.codtipo = tt.codtipo
                         WHERE tt.codt = t.codt AND tt.codtipo = ? AND ti.estado = 1
                           AND ti.sw = 1
                     )
                    """);
            parametros.add(codtipo);
        }
        return new Filtros(sql.toString(), parametros);
    }

    private void agregarFiltroTexto(
            String columna,
            String valor,
            StringBuilder sql,
            List<Object> parametros) {

        if (valor == null || valor.isBlank()) return;
        sql.append(" AND lower(unaccent(").append(columna)
                .append(")) LIKE lower(unaccent(?))");
        parametros.add("%" + valor.trim() + "%");
    }

    private void agregarFiltroCodigo(
            String columna,
            Integer codigo,
            StringBuilder sql,
            List<Object> parametros) {

        if (codigo == null) return;
        sql.append(" AND ").append(columna).append(" = ?");
        parametros.add(codigo);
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

    private record Filtros(String sql, List<Object> parametros) { }
}
