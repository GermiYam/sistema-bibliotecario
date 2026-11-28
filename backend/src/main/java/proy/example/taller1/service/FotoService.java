package proy.example.taller1.service;

import java.io.IOException;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FotoService {

    @Value("${app.fotos.directorio}")
    private String directorioFotos;

    public String guardarFoto(
            MultipartFile archivo,
            int codper) throws IOException {

        if (archivo == null || archivo.isEmpty()) {
            throw new IllegalArgumentException(
                "La fotografia esta vacia"
            );
        }

        if (archivo.getSize() > 5 * 1024 * 1024) {
            throw new IllegalArgumentException(
                "La fotografia no puede superar los 5 MB"
            );
        }

        String tipoContenido = archivo.getContentType();

        if (tipoContenido == null ||
            (!tipoContenido.equals("image/jpeg") &&
             !tipoContenido.equals("image/png"))) {

            throw new IllegalArgumentException(
                "Solo se permiten fotografias JPG, JPEG o PNG"
            );
        }
        
        String nombreOriginal =
                archivo.getOriginalFilename();

        if (nombreOriginal == null ||
            nombreOriginal.isBlank()) {

            throw new IllegalArgumentException(
                "La fotografia no tiene un nombre valido"
            );
        }

        String extension =
                obtenerExtension(nombreOriginal);

        Path directorio =
                Paths.get(directorioFotos);

        Files.createDirectories(directorio);

        String nombreFisico =
                codper + extension;

        Path rutaArchivo =
                directorio.resolve(nombreFisico);
        Files.copy(
        	    archivo.getInputStream(),
        	    rutaArchivo,
        	    StandardCopyOption.REPLACE_EXISTING
        	);
        
        return nombreOriginal;
    }
    
    public String obtenerExtension(
            String nombreArchivo) {

        String nombreMinuscula =
                nombreArchivo.toLowerCase();

        if (nombreMinuscula.endsWith(".jpg")) {
            return ".jpg";
        }

        if (nombreMinuscula.endsWith(".jpeg")) {
            return ".jpeg";
        }

        if (nombreMinuscula.endsWith(".png")) {
            return ".png";
        }

        throw new IllegalArgumentException(
            "La fotografia debe tener extension JPG, JPEG o PNG"
        );
    }

    //obtener fotografia
    public Resource obtenerFoto(
            int codper,
            String nombreArchivo) throws IOException {

        if (nombreArchivo == null ||
            nombreArchivo.isBlank()) {

            throw new IOException(
                    "La fotografia no tiene un nombre valido"
            );
        }

        String nombreFisico;

        if (nombreArchivo.equalsIgnoreCase("default.jpg") ||
            nombreArchivo.equalsIgnoreCase("default.jpeg") ||
            nombreArchivo.equalsIgnoreCase("default.png")) {

            nombreFisico = nombreArchivo;

        } else {

            String extension =
                    obtenerExtension(nombreArchivo);

            nombreFisico = codper + extension;
        }

        Path rutaArchivo = Paths
                .get(directorioFotos)
                .resolve(nombreFisico)
                .normalize();

        Resource recurso =
                new UrlResource(rutaArchivo.toUri());

        if (!recurso.exists() || !recurso.isReadable()) {

            throw new IOException(
                    "La fotografia no existe"
            );
        }

        return recurso;
    }

   
    public void eliminarFoto(
            int codper,
            String nombreArchivo) throws IOException {

        if (nombreArchivo == null ||
            nombreArchivo.isBlank()) {

            return;
        }

        if (nombreArchivo.equalsIgnoreCase("default.jpg") ||
            nombreArchivo.equalsIgnoreCase("default.jpeg") ||
            nombreArchivo.equalsIgnoreCase("default.png")) {

            return;
        }

        String extension =
                obtenerExtension(nombreArchivo);

        String nombreFisico =
                codper + extension;

        Path rutaArchivo = Paths
                .get(directorioFotos)
                .resolve(nombreFisico)
                .normalize();

        Files.deleteIfExists(rutaArchivo);
    }
}