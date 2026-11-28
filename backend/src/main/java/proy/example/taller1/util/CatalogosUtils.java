package proy.example.taller1.util;

public final class CatalogosUtils {

    public static final String TODOS = "TODOS";

    private CatalogosUtils() {
    }

    public static String normalizarEstado(String estado) {

        String valor =
                (estado == null || estado.trim().isEmpty())
                        ? TODOS
                        : estado.trim().toUpperCase();

        if (!valor.equals(TODOS)
                && !valor.equals("0")
                && !valor.equals("1")) {

            throw new IllegalArgumentException(
                    "El estado debe ser 0, 1 o TODOS"
            );
        }

        return valor;
    }

    public static String normalizarTextoOpcional(String valor) {

        return (valor == null || valor.trim().isEmpty())
                ? null
                : valor.trim();
    }

    public static String normalizarGenero(String genero) {

        return (genero == null || genero.trim().isEmpty())
                ? null
                : genero.trim().toUpperCase();
    }
}
