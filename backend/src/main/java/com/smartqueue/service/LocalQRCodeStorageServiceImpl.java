package com.smartqueue.service;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Service
public class LocalQRCodeStorageServiceImpl implements QRCodeStorageService {

    private final Path qrStorageLocation;

    public LocalQRCodeStorageServiceImpl() {
        this.qrStorageLocation = Paths.get("uploads/qrcodes").toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.qrStorageLocation);
        } catch (Exception ex) {
            throw new RuntimeException("Could not create the directory where the QR codes will be stored.", ex);
        }
    }

    @Override
    public String storeQRCodeImage(BufferedImage image, String publicIdentifier) throws IOException {
        String fileName = publicIdentifier + ".png";
        Path targetLocation = this.qrStorageLocation.resolve(fileName);

        File outputFile = targetLocation.toFile();
        ImageIO.write(image, "PNG", outputFile);

        return ServletUriComponentsBuilder.fromCurrentContextPath()
                .path("/uploads/qrcodes/")
                .path(fileName)
                .toUriString();
    }
}
