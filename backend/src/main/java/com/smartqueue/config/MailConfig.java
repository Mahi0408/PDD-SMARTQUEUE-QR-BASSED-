package com.smartqueue.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;

import java.io.FileInputStream;
import java.io.IOException;
import java.util.Properties;

@Configuration
public class MailConfig {

    private static final Logger logger = LoggerFactory.getLogger(MailConfig.class);
    private static final String KEYS_FILE_PATH = "api_keys/keys.txt";

    @Bean
    public JavaMailSender javaMailSender() {
        JavaMailSenderImpl mailSender = new JavaMailSenderImpl();
        Properties keys = new Properties();

        try (FileInputStream fis = new FileInputStream(KEYS_FILE_PATH)) {
            keys.load(fis);
            
            String host = keys.getProperty("MAIL_HOST", "smtp.gmail.com");
            int port = Integer.parseInt(keys.getProperty("MAIL_PORT", "587"));
            String username = keys.getProperty("MAIL_USERNAME");
            String password = keys.getProperty("MAIL_PASSWORD");

            if (username == null || password == null) {
                logger.warn("MAIL_USERNAME or MAIL_PASSWORD not found in {}", KEYS_FILE_PATH);
            }

            mailSender.setHost(host);
            mailSender.setPort(port);
            mailSender.setUsername(username);
            mailSender.setPassword(password);

            Properties props = mailSender.getJavaMailProperties();
            props.put("mail.transport.protocol", "smtp");
            props.put("mail.smtp.auth", "true");
            props.put("mail.smtp.starttls.enable", "true");
            // props.put("mail.debug", "true");

            logger.info("JavaMailSender configured using keys from {}", KEYS_FILE_PATH);
        } catch (IOException e) {
            logger.error("Failed to load keys from {}. Falling back to default properties if any.", KEYS_FILE_PATH, e);
            // Optionally, fallback logic or throw exception
            // We will let it fail or use empty values if file is missing, per requirements.
        }

        return mailSender;
    }
}
