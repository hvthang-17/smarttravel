package com.smarttravel.backend.features.auth.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.Session;
import jakarta.mail.internet.*;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.javamail.*;
import java.net.URI;
import java.util.Properties;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class SmtpResetEmailSenderTest {
    @Test void utf8MessageUsesAuthenticatedSenderAndOpaqueResetCode() throws Exception {
        var sender=mock(JavaMailSender.class);
        when(sender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        var smtp=new SmtpResetEmailSender(sender,"sender@example.test","aaaa bbbb cccc dddd");
        smtp.send("recipient@example.test","opaque_reset-code_123");
        var capture=ArgumentCaptor.forClass(MimeMessage.class); verify(sender).send(capture.capture());
        var mail=capture.getValue();
        assertEquals("sender@example.test",((InternetAddress)mail.getFrom()[0]).getAddress());
        assertEquals("SmartTravel",((InternetAddress)mail.getFrom()[0]).getPersonal());
        assertEquals("recipient@example.test",((InternetAddress)mail.getAllRecipients()[0]).getAddress());
        assertEquals("Mã đặt lại mật khẩu SmartTravel",mail.getSubject());
        assertTrue(mail.getContent().toString().contains("20 phút.\n\nopaque_reset-code_123"));
    }
    @Test void missingPlaceholderOrInvalidSenderNeverSubmitsEmail() {
        var sender=mock(JavaMailSender.class);
        for(String password:new String[]{"","   ","xxxx xxxx xxxx xxxx"}) {
            var smtp=new SmtpResetEmailSender(sender,"sender@example.test",password);
            assertFalse(smtp.configured()); assertThrows(IllegalStateException.class,()->smtp.send("to@example.test","code"));
        }
        assertFalse(new SmtpResetEmailSender(sender,"invalid\r\nBcc:x@example.test","abcd").configured());
        assertFalse(new SmtpResetEmailSender(sender,"","abcd").configured());
        verifyNoInteractions(sender);
    }
    @Test void normalizesGroupedAppPasswordWithoutPuttingItIntoErrors() {
        var sender=new JavaMailSenderImpl();
        var smtp=new SmtpResetEmailSender(sender," sender@example.test ","aaaa bbbb cccc dddd");
        assertTrue(smtp.configured()); assertEquals("aaaabbbbccccdddd",sender.getPassword());
        assertEquals("sender@example.test",sender.getUsername());
        var failing=mock(JavaMailSender.class);
        when(failing.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        doThrow(new MailAuthenticationException("secret-password-and-code")).when(failing).send(any(MimeMessage.class));
        var error=assertThrows(IllegalStateException.class,()->new SmtpResetEmailSender(failing,"sender@example.test","abcd").send("to@example.test","private-code"));
        assertEquals("Email delivery unavailable",error.getMessage()); assertNull(error.getCause());
    }
    @Test void adapterSelectsSmtpWithoutRequiringResendKeyAndRejectsUnknownProvider() {
        var smtp=mock(SmtpResetEmailSender.class); when(smtp.configured()).thenReturn(true);
        var adapter=new ResetEmailAdapter(new ObjectMapper(),URI.create("http://127.0.0.1:1"),"","","smtp",smtp);
        assertTrue(adapter.configured()); adapter.send("to@example.test","code");
        verify(smtp).send("to@example.test","code");
        assertThrows(IllegalArgumentException.class,()->new ResetEmailAdapter(new ObjectMapper(),URI.create("http://127.0.0.1:1"),"","","unknown",smtp));
    }
}
