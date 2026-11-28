package proy.example.taller1.service;

import java.io.IOException;
import java.io.InputStream;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class DocumentoService {

    private static final long TAMANO_MAXIMO = 20L * 1024 * 1024;
    private static final int LONGITUD_MAXIMA_NOMBRE = 200;
    private static final String EXTENSION_PDF = ".pdf";
    private static final String TIPO_PDF = "application/pdf";
    private static final byte[] FIRMA_PDF = { '%', 'P', 'D', 'F', '-' };

    @Value("${app.documentos.directorio}")
    private String directorioDocumentos;

    public DocumentoPendiente crearTemporal(
            MultipartFile archivo,
            int codt,
            int codtipo) throws IOException {

        validarArchivo(archivo);

        String nombreOriginal = normalizarNombreOriginal(
                archivo.getOriginalFilename()
        );

        Path directorio = Paths.get(directorioDocumentos).toAbsolutePath().normalize();
        if (!Files.isDirectory(directorio)) {
            throw new IOException(
                    "La carpeta configurada para documentos no existe"
            );
        }
        if (!Files.isWritable(directorio)) {
            throw new IOException(
                    "La carpeta configurada para documentos no permite escritura"
            );
        }

        String nombreTemporal = codt + "_" + codtipo + "_"
                + UUID.randomUUID() + EXTENSION_PDF + ".tmp";

        Path rutaTemporal = directorio.resolve(nombreTemporal).normalize();

        try {
            try (InputStream entrada = archivo.getInputStream()) {
                Files.copy(entrada, rutaTemporal, StandardCopyOption.REPLACE_EXISTING);
            }

            if (!tieneFirmaPdf(rutaTemporal)) {
                throw new IllegalArgumentException(
                        "El documento no es un PDF válido"
                );
            }
        } catch (IOException | IllegalArgumentException ex) {
            Files.deleteIfExists(rutaTemporal);
            throw ex;
        }

        Path rutaFinal = rutaFinal(directorio, codt, codtipo);

        return new DocumentoPendiente(
                nombreOriginal,
                rutaTemporal,
                rutaFinal
        );
    }

    public CambioArchivo nuevoCambioInstalacion(
            DocumentoPendiente documento) {

        return new CambioArchivo(
                documento.rutaFinal(),
                rutaRespaldo(documento.rutaFinal()),
                documento.rutaTemporal(),
                true
        );
    }

    public CambioArchivo nuevoCambioEliminacion(int codt, int codtipo) {

        Path rutaFinal = rutaDocumento(codt, codtipo);
        return new CambioArchivo(
                rutaFinal,
                rutaRespaldo(rutaFinal),
                null,
                false
        );
    }

    public void aplicarCambio(CambioArchivo cambio) throws IOException {

        if (Files.exists(cambio.rutaFinal())) {
            Files.move(
                    cambio.rutaFinal(),
                    cambio.rutaRespaldo(),
                    StandardCopyOption.REPLACE_EXISTING
            );
            cambio.marcarRespaldoCreado();
        }

        if (cambio.instalarNuevo()) {
            Files.move(
                    cambio.rutaTemporal(),
                    cambio.rutaFinal(),
                    StandardCopyOption.REPLACE_EXISTING
            );
            cambio.marcarNuevoInstalado();
        }
    }

    public void revertirCambio(CambioArchivo cambio) throws IOException {

        IOException error = null;

        if (cambio.nuevoInstalado()) {
            try {
                Files.deleteIfExists(cambio.rutaFinal());
            } catch (IOException ex) {
                error = ex;
            }
        }

        if (cambio.respaldoCreado()
                && Files.exists(cambio.rutaRespaldo())) {
            try {
                Files.move(
                        cambio.rutaRespaldo(),
                        cambio.rutaFinal(),
                        StandardCopyOption.REPLACE_EXISTING
                );
                cambio.marcarRespaldoRestaurado();
            } catch (IOException ex) {
                if (error == null) {
                    error = ex;
                } else {
                    error.addSuppressed(ex);
                }
            }
        }

        try {
            eliminarTemporal(cambio.rutaTemporal());
        } catch (IOException ex) {
            if (error == null) {
                error = ex;
            } else {
                error.addSuppressed(ex);
            }
        }

        if (error != null) {
            throw error;
        }
    }

    public void confirmarCambio(CambioArchivo cambio) throws IOException {

        if (cambio.respaldoCreado()) {
            Files.deleteIfExists(cambio.rutaRespaldo());
            cambio.marcarRespaldoRestaurado();
        }

        eliminarTemporal(cambio.rutaTemporal());
    }

    public void eliminarTemporal(DocumentoPendiente documento) throws IOException {

        eliminarTemporal(documento.rutaTemporal());
    }

    private void eliminarTemporal(Path rutaTemporal) throws IOException {

        if (rutaTemporal != null) {
            Files.deleteIfExists(rutaTemporal);
        }
    }

    public void eliminarDocumento(int codt, int codtipo) throws IOException {

        Path directorio = Paths.get(directorioDocumentos).toAbsolutePath().normalize();
        Files.deleteIfExists(rutaFinal(directorio, codt, codtipo));
    }

    public Path rutaDocumento(int codt, int codtipo) {
        Path directorio = Paths.get(directorioDocumentos)
                .toAbsolutePath()
                .normalize();
        return rutaFinal(directorio, codt, codtipo);
    }

    public boolean existeDocumento(int codt, int codtipo) {
        return Files.isRegularFile(rutaDocumento(codt, codtipo));
    }

    private void validarArchivo(MultipartFile archivo) {

        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException(
                    "El documento digital está vacío"
            );
        }

        if (archivo.getSize() > TAMANO_MAXIMO) {
            throw new IllegalArgumentException(
                    "El documento digital no puede superar los 20 MB"
            );
        }

        String tipoContenido = archivo.getContentType();

        if (tipoContenido != null
                && !tipoContenido.equalsIgnoreCase(TIPO_PDF)
                && !tipoContenido.equalsIgnoreCase(
                        "application/octet-stream"
                )) {

            throw new IllegalArgumentException(
                    "Solo se permiten documentos PDF"
            );
        }

        String nombreOriginal = archivo.getOriginalFilename();

        if (nombreOriginal == null || nombreOriginal.isBlank()) {
            throw new IllegalArgumentException(
                    "El documento digital no tiene un nombre válido"
            );
        }

        if (!nombreOriginal.toLowerCase().endsWith(EXTENSION_PDF)) {
            throw new IllegalArgumentException(
                    "El documento digital debe tener extensión PDF"
            );
        }
    }

    private String normalizarNombreOriginal(String nombreOriginal) {

        String nombre = nombreOriginal
                .replace('\\', '/')
                .trim();

        nombre = nombre.substring(nombre.lastIndexOf('/') + 1).trim();

        if (nombre.isEmpty()) {
            throw new IllegalArgumentException(
                    "El documento digital no tiene un nombre válido"
            );
        }

        if (nombre.length() > LONGITUD_MAXIMA_NOMBRE) {
            throw new IllegalArgumentException(
                    "El nombre del documento no puede superar los 200 caracteres"
            );
        }

        return nombre;
    }

    private boolean tieneFirmaPdf(Path ruta) throws IOException {

        if (Files.size(ruta) < FIRMA_PDF.length) {
            return false;
        }

        try (InputStream entrada = Files.newInputStream(ruta)) {
            byte[] firma = entrada.readNBytes(FIRMA_PDF.length);

            for (int i = 0; i < FIRMA_PDF.length; i++) {
                if (firma[i] != FIRMA_PDF[i]) {
                    return false;
                }
            }
        }

        return true;
    }

    private Path rutaFinal(Path directorio, int codt, int codtipo) {

        return directorio
                .resolve(codt + "_" + codtipo + EXTENSION_PDF)
                .normalize();
    }

    private Path rutaRespaldo(Path rutaFinal) {

        return rutaFinal.resolveSibling(
                rutaFinal.getFileName() + "." + UUID.randomUUID() + ".bak"
        );
    }

    public static final class CambioArchivo {

        private final Path rutaFinal;
        private final Path rutaRespaldo;
        private final Path rutaTemporal;
        private final boolean instalarNuevo;
        private boolean respaldoCreado;
        private boolean nuevoInstalado;

        private CambioArchivo(
                Path rutaFinal,
                Path rutaRespaldo,
                Path rutaTemporal,
                boolean instalarNuevo) {
            this.rutaFinal = rutaFinal;
            this.rutaRespaldo = rutaRespaldo;
            this.rutaTemporal = rutaTemporal;
            this.instalarNuevo = instalarNuevo;
        }

        public Path rutaFinal() { return rutaFinal; }
        public Path rutaRespaldo() { return rutaRespaldo; }
        public Path rutaTemporal() { return rutaTemporal; }
        public boolean instalarNuevo() { return instalarNuevo; }
        public boolean respaldoCreado() { return respaldoCreado; }
        public boolean nuevoInstalado() { return nuevoInstalado; }
        public void marcarRespaldoCreado() { respaldoCreado = true; }
        public void marcarNuevoInstalado() { nuevoInstalado = true; }
        public void marcarRespaldoRestaurado() { respaldoCreado = false; }
    }

    public record DocumentoPendiente(
            String nombreOriginal,
            Path rutaTemporal,
            Path rutaFinal) {
    }
}
