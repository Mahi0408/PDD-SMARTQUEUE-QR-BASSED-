package com.smartqueue.service;

import java.awt.image.BufferedImage;
import java.io.IOException;

public interface QRCodeStorageService {
    String storeQRCodeImage(BufferedImage image, String publicIdentifier) throws IOException;
}
