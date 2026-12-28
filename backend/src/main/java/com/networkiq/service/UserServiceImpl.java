package com.networkiq.service;

import com.networkiq.dto.LoginRequest;
import com.networkiq.dto.LoginResponse;
import com.networkiq.dto.RegisterRequest;
import com.networkiq.exception.BadRequestException;
import com.networkiq.model.Role;
import com.networkiq.model.User;
import com.networkiq.repository.UserRepository;
import com.networkiq.security.JwtTokenProvider;
import com.networkiq.security.UserPrincipal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Slf4j
public class UserServiceImpl implements UserService {

    // Legacy placeholder BCrypt hash previously committed in data.sql that does not match admin123/planner123
    private static final String LEGACY_PLACEHOLDER_HASH =
            "$2a$10$8.UnVuG9HHgffUDAlk8qCOuy5ErwBi6x3mK6yDSgOFaM69OCs5e5e";

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Value("${seed.admin.password:admin123}")
    private String seedAdminPassword;

    @Value("${seed.planner.password:planner123}")
    private String seedPlannerPassword;

    @Autowired
    public UserServiceImpl(AuthenticationManager authenticationManager,
                           UserRepository userRepository,
                           PasswordEncoder passwordEncoder,
                           JwtTokenProvider tokenProvider) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenProvider = tokenProvider;
    }

    @Override
    public LoginResponse authenticateUser(LoginRequest loginRequest) {
        String identifier = loginRequest.getUsername().trim();
        log.info("Attempting to authenticate user: {}", identifier);
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        identifier,
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);
        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();

        log.info("Authentication successful for user: {}", userPrincipal.getUsername());
        return LoginResponse.builder()
                .token(jwt)
                .tokenType("Bearer")
                .username(userPrincipal.getUsername())
                .email(userPrincipal.getEmail())
                .role(userPrincipal.getRole())
                .build();
    }

    @Override
    @Transactional
    public User registerUser(RegisterRequest registerRequest) {
        String username = registerRequest.getUsername().trim();
        String email = registerRequest.getEmail().trim().toLowerCase();
        log.info("Registering user: {}", username);
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new BadRequestException("Username is already taken!");
        }

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("Email Address already in use!");
        }

        Role userRole = Role.ROLE_PLANNER;
        if (registerRequest.getRole() != null && !registerRequest.getRole().isBlank()) {
            try {
                userRole = Role.valueOf(registerRequest.getRole().trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                throw new BadRequestException("Invalid role specified. Supported roles are ROLE_ADMIN or ROLE_PLANNER.");
            }
        }

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .role(userRole)
                .build();

        return userRepository.save(user);
    }

    @Override
    @Transactional
    public void seedAdminUser() {
        ensureSeedUser("admin", "admin@networkiq.com", seedAdminPassword, Role.ROLE_ADMIN);
    }

    @Override
    @Transactional
    public void seedDefaultUsers() {
        ensureSeedUser("admin", "admin@networkiq.com", seedAdminPassword, Role.ROLE_ADMIN);
        ensureSeedUser("planner", "planner@networkiq.com", seedPlannerPassword, Role.ROLE_PLANNER);
    }

    private void ensureSeedUser(String username, String email, String rawPassword, Role role) {
        userRepository.findByUsername(username).ifPresentOrElse(existing -> {
            if (LEGACY_PLACEHOLDER_HASH.equals(existing.getPassword())) {
                log.info("Repairing legacy placeholder password hash for seeded user: {}", username);
                existing.setPassword(passwordEncoder.encode(rawPassword));
                userRepository.save(existing);
            } else {
                log.debug("Seeded user '{}' already exists with a valid password hash.", username);
            }
        }, () -> {
            log.info("Seeding default user '{}' ({})...", username, role);
            User user = User.builder()
                    .username(username)
                    .email(email)
                    .password(passwordEncoder.encode(rawPassword))
                    .role(role)
                    .build();
            userRepository.save(user);
            log.info("Default user '{}' successfully seeded.", username);
        });
    }
}
