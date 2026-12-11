package com.smartqueue.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

@Service
@RequiredArgsConstructor
@Slf4j
@SuppressWarnings("null")
public class EmailService {

    private final JavaMailSender javaMailSender;

    public void sendOtpEmail(String to, String otp, String role) {
        try {
            jakarta.mail.internet.MimeMessage message = javaMailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(message, true, "UTF-8");
            
            String roleText = "User";
            if ("OWNER".equalsIgnoreCase(role)) {
                roleText = "Shop Owner";
            } else if ("CUSTOMER".equalsIgnoreCase(role)) {
                roleText = "Customer";
            }

            String htmlContent = "<div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #eaeaec; border-radius: 10px; background-color: #fcfcfc;\">" +
                    "<div style=\"text-align: center; margin-bottom: 30px;\">" +
                    "<h1 style=\"color: #4f46e5; margin: 0; font-size: 28px;\">SmartQueue</h1>" +
                    "</div>" +
                    "<div style=\"background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); text-align: center;\">" +
                    "<h2 style=\"color: #1f2937; margin-top: 0; font-size: 22px;\">Verify Your Email</h2>" +
                    "<p style=\"color: #4b5563; font-size: 16px; margin-bottom: 10px;\">Hello! You are registering as a <strong>" + roleText + "</strong>.</p>" +
                    "<p style=\"color: #4b5563; font-size: 16px; margin-bottom: 30px;\">Please use the verification code below to complete your registration:</p>" +
                    "<div style=\"background-color: #f3f4f6; border: 1px dashed #9ca3af; border-radius: 8px; padding: 20px; display: inline-block; margin-bottom: 30px;\">" +
                    "<span style=\"font-size: 42px; font-weight: bold; letter-spacing: 8px; color: #111827;\">" + otp + "</span>" +
                    "</div>" +
                    "<p style=\"color: #6b7280; font-size: 14px; margin: 0;\">This code will expire in 5 minutes.</p>" +
                    "</div>" +
                    "<div style=\"text-align: center; margin-top: 20px;\">" +
                    "<p style=\"color: #9ca3af; font-size: 12px; margin: 0;\">&copy; " + java.time.Year.now().getValue() + " SmartQueue. All rights reserved.</p>" +
                    "</div>" +
                    "</div>";

            helper.setTo(to);
            helper.setSubject("SmartQueue - Your Verification Code");
            helper.setText(htmlContent, true);

            javaMailSender.send(message);
            log.info("Sent HTML OTP to email: {} for role: {}", to, roleText);
        } catch (Exception e) {
            log.error("Failed to send OTP to email: {}", to, e);
            throw new RuntimeException("Failed to send OTP email", e);
        }
    }

    public void sendCallNextEmail(String to, String customerName, String tokenNumber, String queueName) {
        try {
            jakarta.mail.internet.MimeMessage message = javaMailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(message, true, "UTF-8");
            
            String safeName = HtmlUtils.htmlEscape(customerName != null ? customerName : "Customer");
            String safeToken = HtmlUtils.htmlEscape(tokenNumber != null ? tokenNumber : "");
            String safeQueue = HtmlUtils.htmlEscape(queueName != null ? queueName : "Queue");

            String htmlContent = "<div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #eaeaec; border-radius: 10px; background-color: #fcfcfc;\">" +
                    "<div style=\"text-align: center; margin-bottom: 30px;\">" +
                    "<h1 style=\"color: #4f46e5; margin: 0; font-size: 28px;\">SmartQueue</h1>" +
                    "</div>" +
                    "<div style=\"background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); text-align: center;\">" +
                    "<h2 style=\"color: #10b981; margin-top: 0; font-size: 22px;\">It's Your Turn!</h2>" +
                    "<p style=\"color: #4b5563; font-size: 16px; margin-bottom: 20px;\">Hello <strong>" + safeName + "</strong>,</p>" +
                    "<p style=\"color: #4b5563; font-size: 16px; margin-bottom: 30px;\">It is now your turn for <strong>" + safeQueue + "</strong>.</p>" +
                    "<div style=\"background-color: #f3f4f6; border: 1px dashed #9ca3af; border-radius: 8px; padding: 20px; display: inline-block; margin-bottom: 30px;\">" +
                    "<span style=\"font-size: 32px; font-weight: bold; color: #111827;\">Token: " + safeToken + "</span>" +
                    "</div>" +
                    "<p style=\"color: #6b7280; font-size: 14px; margin: 0;\">Please head over to the counter now.</p>" +
                    "</div>" +
                    "<div style=\"text-align: center; margin-top: 20px;\">" +
                    "<p style=\"color: #9ca3af; font-size: 12px; margin: 0;\">&copy; " + java.time.Year.now().getValue() + " SmartQueue. All rights reserved.</p>" +
                    "</div>" +
                    "</div>";

            helper.setTo(to);
            helper.setSubject("SmartQueue - It's your turn!");
            helper.setText(htmlContent, true);

            javaMailSender.send(message);
            log.info("Sent Call Next email to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send Call Next email to: {}", to, e);
            // We don't throw exception here so it doesn't break the flow if email fails.
        }
    }

    public void sendRecoveryCallEmail(String to, String customerName, String tokenNumber, String queueName) {
        try {
            jakarta.mail.internet.MimeMessage message = javaMailSender.createMimeMessage();
            org.springframework.mail.javamail.MimeMessageHelper helper = new org.springframework.mail.javamail.MimeMessageHelper(message, true, "UTF-8");
            
            String safeName = HtmlUtils.htmlEscape(customerName != null ? customerName : "Customer");
            String safeToken = HtmlUtils.htmlEscape(tokenNumber != null ? tokenNumber : "");
            String safeQueue = HtmlUtils.htmlEscape(queueName != null ? queueName : "Queue");

            String htmlContent = "<div style=\"font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #eaeaec; border-radius: 10px; background-color: #fcfcfc;\">" +
                    "<div style=\"text-align: center; margin-bottom: 30px;\">" +
                    "<h1 style=\"color: #4f46e5; margin: 0; font-size: 28px;\">SmartQueue</h1>" +
                    "</div>" +
                    "<div style=\"background-color: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05); text-align: center;\">" +
                    "<h2 style=\"color: #f59e0b; margin-top: 0; font-size: 22px;\">Are you still coming?</h2>" +
                    "<p style=\"color: #4b5563; font-size: 16px; margin-bottom: 20px;\">Hello <strong>" + safeName + "</strong>,</p>" +
                    "<p style=\"color: #4b5563; font-size: 16px; margin-bottom: 30px;\">You missed your turn for <strong>" + safeQueue + "</strong>. We have placed your token (<strong>" + safeToken + "</strong>) in the recovery queue.</p>" +
                    "<p style=\"color: #6b7280; font-size: 14px; margin: 0;\">Please approach the staff immediately if you are still around, otherwise your token will be cancelled.</p>" +
                    "</div>" +
                    "<div style=\"text-align: center; margin-top: 20px;\">" +
                    "<p style=\"color: #9ca3af; font-size: 12px; margin: 0;\">&copy; " + java.time.Year.now().getValue() + " SmartQueue. All rights reserved.</p>" +
                    "</div>" +
                    "</div>";

            helper.setTo(to);
            helper.setSubject("SmartQueue - Are you still coming?");
            helper.setText(htmlContent, true);

            javaMailSender.send(message);
            log.info("Sent Recovery Call email to: {}", to);
        } catch (Exception e) {
            log.error("Failed to send Recovery Call email to: {}", to, e);
        }
    }
}
