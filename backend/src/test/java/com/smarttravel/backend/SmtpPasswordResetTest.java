package com.smarttravel.backend;

import com.fasterxml.jackson.databind.*;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailAuthenticationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import java.util.*;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,properties={
        "app.reset.email-provider=smtp","spring.mail.username=sender@example.test","spring.mail.password=test-password"})
@ActiveProfiles("test")
@ContextConfiguration(initializers=TestDatabaseGuard.class)
class SmtpPasswordResetTest {
    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper json;
    @Autowired JdbcTemplate db;
    @MockitoBean JavaMailSender mail;
    private final BlockingQueue<MimeMessage> received=new LinkedBlockingQueue<>();

    @BeforeEach void setupMail() {
        when(mail.createMimeMessage()).thenAnswer(call->new MimeMessage(Session.getInstance(new Properties())));
        doAnswer(call->{ received.add(call.getArgument(0)); return null; }).when(mail).send(any(MimeMessage.class));
    }
    private JsonNode call(HttpMethod method,String path,Object body,String token,int expected) throws Exception {
        var headers=new HttpHeaders(); if(token!=null) headers.setBearerAuth(token);
        var response=http.exchange("/api/v1"+path,method,new HttpEntity<>(body,headers),String.class);
        assertEquals(expected,response.getStatusCode().value(),response::getBody);
        return json.readTree(response.getBody());
    }
    @Test void smtpRequestDeliversCodeThenResetRevokesOldPasswordSessionAndReuse() throws Exception {
        String email="smtp-"+UUID.randomUUID()+"@example.test";
        var user=call(HttpMethod.POST,"/auth/register",Map.of("email",email,"fullName","SMTP traveler","password","StrongPass123!"),null,200).path("data");
        var unknown=call(HttpMethod.POST,"/auth/forgot-password",Map.of("email","missing-"+UUID.randomUUID()+"@example.test"),null,202);
        var requested=call(HttpMethod.POST,"/auth/forgot-password",Map.of("email",email),null,202);
        assertEquals(unknown.path("message"),requested.path("message"));
        var message=received.poll(5,TimeUnit.SECONDS); assertNotNull(message);
        assertEquals(email,message.getAllRecipients()[0].toString());
        var code=message.getContent().toString().split("\\R\\R")[1].strip();
        assertEquals(43,code.length());
        var stored=db.queryForObject("select token_hash from password_reset_tokens where user_id=?",byte[].class,user.path("id").asLong());
        assertArrayEquals(java.security.MessageDigest.getInstance("SHA-256").digest(code.getBytes(java.nio.charset.StandardCharsets.UTF_8)),stored);
        var reset=Map.of("code",code,"password","ChangedPass456!");
        call(HttpMethod.POST,"/auth/reset-password",reset,null,200);
        call(HttpMethod.GET,"/auth/profile",null,user.path("token").asText(),401);
        call(HttpMethod.POST,"/auth/login",Map.of("email",email,"password","StrongPass123!"),null,401);
        call(HttpMethod.POST,"/auth/login",Map.of("email",email,"password","ChangedPass456!"),null,200);
        call(HttpMethod.POST,"/auth/reset-password",reset,null,400);
    }
    @Test void failedSmtpDeliveryDiscardsOnlyFailedCodeAndDoesNotExposeCredentials() throws Exception {
        var failed=new CountDownLatch(1);
        doAnswer(call->{ failed.countDown(); throw new MailAuthenticationException("private-smtp-secret"); }).when(mail).send(any(MimeMessage.class));
        String email="smtp-failed-"+UUID.randomUUID()+"@example.test";
        var user=call(HttpMethod.POST,"/auth/register",Map.of("email",email,"fullName","SMTP traveler","password","StrongPass123!"),null,200).path("data");
        var response=call(HttpMethod.POST,"/auth/forgot-password",Map.of("email",email),null,202);
        assertFalse(response.toString().contains("private-smtp-secret"));
        assertTrue(failed.await(5,TimeUnit.SECONDS));
        org.awaitility.Awaitility.await().atMost(java.time.Duration.ofSeconds(5)).untilAsserted(()->
                assertEquals(0,db.queryForObject("select count(*) from password_reset_tokens where user_id=?",Integer.class,user.path("id").asLong())));
        call(HttpMethod.POST,"/auth/login",Map.of("email",email,"password","StrongPass123!"),null,200);
    }
}
