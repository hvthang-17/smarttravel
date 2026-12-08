package com.smarttravel.backend.features.auth.service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.InternetAddress;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

@Component
public class SmtpResetEmailSender {
    private final JavaMailSender sender;
    private final String username;
    private final boolean configured;

    public SmtpResetEmailSender(JavaMailSender sender, @Value("${spring.mail.username:}") String username,
                                @Value("${spring.mail.password:}") String password) {
        this.sender = sender;
        this.username = username.strip();
        String secret = password.replaceAll("\\s", "");
        if (sender instanceof JavaMailSenderImpl implementation) {
            implementation.setUsername(this.username);
            implementation.setPassword(secret);
        }
        configured = address(this.username) && !secret.isBlank() && !secret.matches("(?i)x+");
    }

    public boolean configured() { return configured; }

    public void send(String email, String code) {
        if (!configured) throw new IllegalStateException("Email delivery not configured");
        try {
            var message = sender.createMimeMessage();
            var helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(new InternetAddress(username, "SmartTravel", "UTF-8"));
            helper.setTo(email);
            helper.setSubject("Mã đặt lại mật khẩu SmartTravel");
            helper.setText("Nhập mã sau vào màn hình Đặt lại mật khẩu trong SmartTravel. Mã có hiệu lực 20 phút.\n\n" + code, false);
            sender.send(message);
        } catch (MessagingException | java.io.UnsupportedEncodingException | MailException | IllegalArgumentException error) {
            throw new IllegalStateException("Email delivery unavailable");
        }
    }

    private static boolean address(String value) {
        if (value.contains("\r") || value.contains("\n") || value.isBlank()) return false;
        try {
            var parsed = new InternetAddress(value, true);
            parsed.validate();
            return parsed.getAddress().equals(value);
        } catch (jakarta.mail.internet.AddressException invalid) { return false; }
    }
}
