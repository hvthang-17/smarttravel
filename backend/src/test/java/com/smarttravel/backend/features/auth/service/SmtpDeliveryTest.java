package com.smarttravel.backend.features.auth.service;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.Properties;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;

class SmtpDeliveryTest {
    @Test void requiredStartTlsRefusesPlaintextServerBeforeSendingResetCode() throws Exception {
        try(var server=new ServerSocket(0,1,InetAddress.getLoopbackAddress()); var worker=Executors.newSingleThreadExecutor()) {
            server.setSoTimeout(3000); var received=worker.submit(()->receive(server));
            var sender=new JavaMailSenderImpl(); sender.setHost(server.getInetAddress().getHostAddress()); sender.setPort(server.getLocalPort());
            sender.getJavaMailProperties().setProperty("mail.smtp.starttls.enable","true");
            sender.getJavaMailProperties().setProperty("mail.smtp.starttls.required","true");
            sender.getJavaMailProperties().setProperty("mail.smtp.connectiontimeout","1000");
            sender.getJavaMailProperties().setProperty("mail.smtp.timeout","2000");
            assertThrows(IllegalStateException.class,()->new SmtpResetEmailSender(sender,"sender@example.test","test-password")
                    .send("recipient@example.test","must-not-be-sent"));
            assertFalse(new String(received.get(3,TimeUnit.SECONDS),StandardCharsets.UTF_8).contains("must-not-be-sent"));
        }
    }
    @Test void actualMailTransportDeliversUtf8ToLoopbackSmtpWithoutInternet() throws Exception {
        try(var server=new ServerSocket(0,1,InetAddress.getLoopbackAddress()); var worker=Executors.newSingleThreadExecutor()) {
            server.setSoTimeout(3000);
            var received=worker.submit(()->receive(server));
            var sender=new JavaMailSenderImpl(); sender.setHost(server.getInetAddress().getHostAddress()); sender.setPort(server.getLocalPort());
            var properties=sender.getJavaMailProperties();
            properties.setProperty("mail.smtp.auth","false");
            properties.setProperty("mail.smtp.starttls.enable","false");
            properties.setProperty("mail.smtp.connectiontimeout","1000");
            properties.setProperty("mail.smtp.timeout","2000");
            properties.setProperty("mail.smtp.writetimeout","2000");
            new SmtpResetEmailSender(sender,"sender@example.test","test-password").send("recipient@example.test","test-only-opaque-code");
            var message=new MimeMessage(Session.getInstance(new Properties()),new ByteArrayInputStream(received.get(3,TimeUnit.SECONDS)));
            assertEquals("Mã đặt lại mật khẩu SmartTravel",message.getSubject());
            assertTrue(message.getContent().toString().contains("test-only-opaque-code"));
            assertEquals("recipient@example.test",message.getAllRecipients()[0].toString());
        }
    }
    private byte[] receive(ServerSocket server) throws Exception {
        try(var socket=server.accept()) {
            socket.setSoTimeout(3000);
            var reader=new BufferedReader(new InputStreamReader(socket.getInputStream(),StandardCharsets.UTF_8));
            var writer=new BufferedWriter(new OutputStreamWriter(socket.getOutputStream(),StandardCharsets.UTF_8));
            reply(writer,"220 localhost SMTP test"); var data=new StringBuilder();
            String line;
            while((line=reader.readLine())!=null) {
                if(line.startsWith("EHLO")) { reply(writer,"250-localhost"); reply(writer,"250 SIZE 1048576"); }
                else if(line.startsWith("HELO")||line.startsWith("MAIL FROM")||line.startsWith("RCPT TO")||line.equals("RSET")) reply(writer,"250 OK");
                else if(line.equals("DATA")) {
                    reply(writer,"354 End with dot");
                    while((line=reader.readLine())!=null&&!line.equals(".")) data.append(line.startsWith("..")?line.substring(1):line).append("\r\n");
                    reply(writer,"250 queued");
                } else if(line.equals("QUIT")) { reply(writer,"221 bye"); break; }
                else reply(writer,"500 unsupported");
            }
            return data.toString().getBytes(StandardCharsets.UTF_8);
        }
    }
    private void reply(BufferedWriter writer,String response) throws IOException { writer.write(response+"\r\n"); writer.flush(); }
}
