package com.smarttravel.backend.features.auth.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smarttravel.backend.common.ApiResponse;
import jakarta.servlet.FilterChain;
import org.springframework.dao.DataAccessException;
import org.springframework.transaction.TransactionException;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;
import com.smarttravel.backend.features.auth.repository.UserRepository;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    public record Session(long userId, long authVersion) {}

    private final JwtTokenProvider tokenProvider;
    private final UserRepository userRepository;

    private final ObjectMapper json;

    public JwtAuthenticationFilter(JwtTokenProvider tokenProvider, UserRepository userRepository, ObjectMapper json) {
        this.json = json;
        this.tokenProvider = tokenProvider;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String jwt = getJwtFromRequest(request);
        var identity = jwt == null ? java.util.Optional.<JwtTokenProvider.Identity>empty() : tokenProvider.readIdentity(jwt);
        if (identity.isPresent()) {
            var claims = identity.get();
            try {
                userRepository.findByEmail(claims.email())
                        .filter(user -> "ACTIVE".equals(user.getStatus()) && user.getId() == claims.userId()
                                && user.getAuthVersion() == claims.authVersion())
                        .ifPresent(user -> {
                            var authentication = new UsernamePasswordAuthenticationToken(
                                    user.getEmail(), null, Collections.singletonList(new SimpleGrantedAuthority(user.getRole())));
                            authentication.setDetails(new Session(user.getId(), user.getAuthVersion()));
                            SecurityContextHolder.getContext().setAuthentication(authentication);
                        });
            } catch (DataAccessException | TransactionException ex) {
                logger.error("Authentication storage unavailable: " + ex.getClass().getSimpleName());
                response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
                response.setContentType("application/json;charset=UTF-8");
                json.writeValue(response.getOutputStream(), ApiResponse.error("Tạm thời không thể kiểm tra phiên đăng nhập"));
                return;
            }
        }

        filterChain.doFilter(request, response);
    }

    private String getJwtFromRequest(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }
}
