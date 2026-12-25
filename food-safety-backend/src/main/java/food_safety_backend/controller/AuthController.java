
package food_safety_backend.controller;

import food_safety_backend.dto.AuthResponse;
import food_safety_backend.dto.LoginRequest;
import food_safety_backend.dto.RegisterRequest;
import food_safety_backend.entity.User;
import food_safety_backend.service.AuthService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    // Public registration: CITIZEN only
    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request) {

        AuthResponse response = authService.register(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(response);
    }

    // ADMIN-only inspector creation
    @PostMapping("/admin/inspectors")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, Object>> createInspector(
            @Valid @RequestBody RegisterRequest request) {

        User inspector = authService.createInspector(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(Map.of(
                        "message", "Inspector account created successfully",
                        "userId", inspector.getId(),
                        "fullName", inspector.getFullName(),
                        "email", inspector.getEmail(),
                        "role", inspector.getRole()
                ));
    }

    // ADMIN-only Inspector password reset
    @PutMapping("/admin/inspectors/reset-password")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> resetInspectorPassword(
            @RequestBody Map<String, String> request) {

        String email = request.get("email");
        String newPassword = request.get("newPassword");

        authService.resetInspectorPassword(email, newPassword);

        return ResponseEntity.ok(
                Map.of("message", "Inspector password reset successfully")
        );
    }

    // User Login
    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request) {

        AuthResponse response = authService.login(request);

        return ResponseEntity.ok(response);
    }
}
