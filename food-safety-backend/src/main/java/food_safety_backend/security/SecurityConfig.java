
package food_safety_backend.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            .csrf(csrf -> csrf.disable())

            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authorizeHttpRequests(auth -> auth

                // Public authentication endpoints
                .requestMatchers(
                    "/api/auth/register",
                    "/api/auth/login"
                ).permitAll()

                // Public QR vendor verification
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/vendors/*/verify"
                ).permitAll()

                // Only ADMIN and AUTHORITY can add vendors
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/vendors",
                    "/api/vendors/**"
                ).hasAnyRole("ADMIN", "AUTHORITY")

                // Only ADMIN and AUTHORITY can update vendors
                .requestMatchers(
                    HttpMethod.PUT,
                    "/api/vendors",
                    "/api/vendors/**"
                ).hasAnyRole("ADMIN", "AUTHORITY")

                // Only ADMIN and AUTHORITY can delete vendors
                .requestMatchers(
                    HttpMethod.DELETE,
                    "/api/vendors",
                    "/api/vendors/**"
                ).hasAnyRole("ADMIN", "AUTHORITY")

                // ADMIN, AUTHORITY and INSPECTOR can view vendors
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/vendors",
                    "/api/vendors/*"
                ).hasAnyRole("ADMIN", "AUTHORITY", "INSPECTOR")

                // All other protected endpoints require authentication
                .anyRequest().authenticated()
            )

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        // Allow local development and mobile hotspot access
        configuration.setAllowedOriginPatterns(List.of(
            "http://localhost:*",
            "http://127.0.0.1:*",
            "http://10.*.*.*:*",
            "http://192.168.*.*:*",
            "http://172.16.*.*:*"
        ));

        configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "DELETE",
            "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }
}
