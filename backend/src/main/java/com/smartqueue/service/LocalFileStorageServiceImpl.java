package com.smartqueue.service;

import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

@Service
@SuppressWarnings("null")
public class LocalFileStorageServiceImpl implements FileStorageService {

    private final Path fileStorageLocation;

    public LocalFileStorageServiceImpl() {
        this.fileStorageLocation = Paths.get("uploads").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.fileStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the uploaded files will be stored.", ex);
        }
    }

    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/png", "image/jpeg", "image/jpg", "image/webp"
    );
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".png", ".jpg", ".jpeg", ".webp"
    );

    @Override
    public String storeFile(MultipartFile file, String directory) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file must not be empty.");
        }
        if (directory == null || directory.isBlank() || directory.contains("..")) {
            throw new IllegalArgumentException("Invalid upload directory.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new IllegalArgumentException("File size exceeds maximum 5MB limit.");
        }
        String rawFilename = file.getOriginalFilename();
        String originalFileName = StringUtils.cleanPath(rawFilename != null ? rawFilename : "");
        if (originalFileName.contains("..")) {
            throw new IllegalArgumentException("Invalid file path sequence in filename.");
        }
        String lowerName = originalFileName.toLowerCase();
        boolean validExt = ALLOWED_EXTENSIONS.stream().anyMatch(lowerName::endsWith);
        String rawContentType = file.getContentType();
        String contentType = rawContentType != null ? rawContentType.toLowerCase() : "";
        boolean validMime = ALLOWED_CONTENT_TYPES.contains(contentType);
        if (!validExt || !validMime) {
            throw new IllegalArgumentException("Only PNG, JPEG, and WEBP image files are allowed.");
        }

        String fileName = UUID.randomUUID().toString() + "_" + originalFileName;

        Path targetLocation = this.fileStorageLocation.resolve(directory).normalize();
        if (!targetLocation.startsWith(this.fileStorageLocation)) {
            throw new IllegalArgumentException("Invalid upload directory.");
        }
        Files.createDirectories(targetLocation);

        Path filePath = targetLocation.resolve(fileName).normalize();
        if (!filePath.startsWith(targetLocation)) {
            throw new IllegalArgumentException("Invalid file path.");
        }
        try (InputStream inputStream = file.getInputStream()) {
            Files.copy(inputStream, filePath, StandardCopyOption.REPLACE_EXISTING);
        }

        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/")
                .path(directory + "/")
                .path(fileName)
                .toUriString();
    }

    @Override
    public void deleteFile(String fileUrl) {
        // Implementation for local delete if necessary.
        // For now, we are focusing on upload.
    }
}
