
package food_safety_backend.service;

import food_safety_backend.dto.AuthResponse;
import food_safety_backend.dto.LoginRequest;
import food_safety_backend.dto.RegisterRequest;
import food_safety_backend.entity.User;
import food_safety_backend.repository.UserRepository;
import food_safety_backend.security.JwtService;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    // Public registration: CITIZEN only
    public AuthResponse register(RegisterRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        User user = new User();

        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole("CITIZEN");

        User savedUser = userRepository.save(user);

        String token = jwtService.generateToken(savedUser.getEmail());

        return new AuthResponse(
                token,
                savedUser.getId(),
                savedUser.getFullName(),
                savedUser.getEmail(),
                savedUser.getRole()
        );
    }

    // ADMIN creates an INSPECTOR account
    public User createInspector(RegisterRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email is already registered"
            );
        }

        User inspector = new User();

        inspector.setFullName(request.getFullName().trim());
        inspector.setEmail(email);
        inspector.setPassword(
                passwordEncoder.encode(request.getPassword())
        );

        // Role is fixed; it cannot come from public input.
        inspector.setRole("INSPECTOR");

        return userRepository.save(inspector);
    }

    // User Login
    public AuthResponse login(LoginRequest request) {

        String email = request.getEmail().trim().toLowerCase();

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid email or password"
                ));

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPassword())) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Invalid email or password"
            );
        }

        String token = jwtService.generateToken(user.getEmail());

        return new AuthResponse(
                token,
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole()
        );
    }
    // ADMIN resets an existing INSPECTOR password
public void resetInspectorPassword(String email, String newPassword) {

    String normalizedEmail = email.trim().toLowerCase();

    User inspector = userRepository.findByEmail(normalizedEmail)
            .orElseThrow(() -> new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Inspector account not found"
            ));

    if (!"INSPECTOR".equalsIgnoreCase(inspector.getRole())) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "This account is not an Inspector account"
        );
    }

    if (newPassword == null || newPassword.length() < 8) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Password must contain at least 8 characters"
        );
    }

    inspector.setPassword(passwordEncoder.encode(newPassword));
    userRepository.save(inspector);
}
public boolean checkAdminPassword(String rawPassword) {

    User admin = userRepository.findByEmail("admin@foodsafe.com")
            .orElseThrow();

    return passwordEncoder.matches(
            rawPassword,
            admin.getPassword()
    );
}
}
