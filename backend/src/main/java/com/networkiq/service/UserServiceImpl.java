package com.networkiq.service;

import com.networkiq.dto.LoginRequest;
import com.networkiq.dto.LoginResponse;
import com.networkiq.dto.RegisterRequest;
import com.networkiq.exception.BadRequestException;
import com.networkiq.exception.ResourceNotFoundException;
import com.networkiq.model.Role;
import com.networkiq.model.Store;
import com.networkiq.model.User;
import com.networkiq.model.Warehouse;
import com.networkiq.repository.StoreRepository;
import com.networkiq.repository.UserRepository;
import com.networkiq.repository.WarehouseRepository;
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
    private final StoreRepository storeRepository;
    private final WarehouseRepository warehouseRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;

    @Value("${seed.admin.password:admin123}")
    private String seedAdminPassword;

    @Value("${seed.planner.password:planner123}")
    private String seedPlannerPassword;

    @Value("${seed.west-manager.password:west123}")
    private String seedWestManagerPassword;

    @Value("${seed.north-manager.password:north123}")
    private String seedNorthManagerPassword;

    @Autowired
    public UserServiceImpl(AuthenticationManager authenticationManager,
                           UserRepository userRepository,
                           StoreRepository storeRepository,
                           WarehouseRepository warehouseRepository,
                           PasswordEncoder passwordEncoder,
                           JwtTokenProvider tokenProvider) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.storeRepository = storeRepository;
        this.warehouseRepository = warehouseRepository;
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
                .assignedStoreId(userPrincipal.getAssignedStoreId())
                .assignedStoreName(userPrincipal.getAssignedStoreName())
                .assignedWarehouseId(userPrincipal.getAssignedWarehouseId())
                .assignedWarehouseName(userPrincipal.getAssignedWarehouseName())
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

        if (registerRequest.getAssignedStoreId() != null && registerRequest.getAssignedWarehouseId() != null) {
            throw new BadRequestException("A manager can be assigned to either a Store or a Warehouse, not both.");
        }

        Store assignedStore = registerRequest.getAssignedStoreId() != null
                ? storeRepository.findById(registerRequest.getAssignedStoreId())
                        .orElseThrow(() -> new ResourceNotFoundException("Store", "id", registerRequest.getAssignedStoreId()))
                : null;
        Warehouse assignedWarehouse = registerRequest.getAssignedWarehouseId() != null
                ? warehouseRepository.findById(registerRequest.getAssignedWarehouseId())
                        .orElseThrow(() -> new ResourceNotFoundException("Warehouse", "id", registerRequest.getAssignedWarehouseId()))
                : null;

        User user = User.builder()
                .username(username)
                .email(email)
                .password(passwordEncoder.encode(registerRequest.getPassword()))
                .role(userRole)
                .assignedStore(assignedStore)
                .assignedWarehouse(assignedWarehouse)
                .build();

        return userRepository.save(user);
    }

    @Override
    @Transactional
    public void seedAdminUser() {
        ensureSeedUser("admin", "admin@networkiq.com", seedAdminPassword, Role.ROLE_ADMIN, null);
    }

    @Override
    @Transactional
    public void seedDefaultUsers() {
        ensureSeedUser("admin", "admin@networkiq.com", seedAdminPassword, Role.ROLE_ADMIN, null);
        ensureSeedUser("planner", "planner@networkiq.com", seedPlannerPassword, Role.ROLE_PLANNER, null);

        Warehouse westHub = findWarehouseByNameOrId("West Logistics Hub", 1L);
        Warehouse northHub = findWarehouseByNameOrId("North Logistics Hub", 2L);
        if (westHub != null) {
            ensureSeedUser("west_mgr", "west.manager@networkiq.com", seedWestManagerPassword, Role.ROLE_PLANNER, westHub);
        }
        if (northHub != null) {
            ensureSeedUser("north_mgr", "north.manager@networkiq.com", seedNorthManagerPassword, Role.ROLE_PLANNER, northHub);
        }
    }

    private Warehouse findWarehouseByNameOrId(String name, Long fallbackId) {
        return warehouseRepository.findAll().stream()
                .filter(w -> name.equalsIgnoreCase(w.getName()))
                .findFirst()
                .orElseGet(() -> warehouseRepository.findById(fallbackId).orElse(null));
    }

    private void ensureSeedUser(String username, String email, String rawPassword, Role role, Warehouse warehouse) {
        userRepository.findByUsername(username).ifPresentOrElse(existing -> {
            boolean dirty = false;
            if (LEGACY_PLACEHOLDER_HASH.equals(existing.getPassword())) {
                log.info("Repairing legacy placeholder password hash for seeded user: {}", username);
                existing.setPassword(passwordEncoder.encode(rawPassword));
                dirty = true;
            }
            if (warehouse != null && existing.getAssignedWarehouse() == null && existing.getAssignedStore() == null) {
                existing.setAssignedWarehouse(warehouse);
                dirty = true;
            }
            if (dirty) {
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
                    .assignedWarehouse(warehouse)
                    .build();
            userRepository.save(user);
            log.info("Default user '{}' successfully seeded.", username);
        });
    }
}
