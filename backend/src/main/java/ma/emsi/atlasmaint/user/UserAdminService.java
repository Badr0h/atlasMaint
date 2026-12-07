package ma.emsi.atlasmaint.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.security.CurrentUser;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserAdminService {

    public record UserDto(Long id, String email, String fullName, boolean active, List<String> roles, Instant createdAt) {
        static UserDto of(UserAccount u) {
            return new UserDto(u.getId(), u.getEmail(), u.getFullName(), u.isActive(),
                    u.getRoles().stream().map(Role::getCode).sorted().toList(), u.getCreatedAt());
        }
    }

    public record CreateUserRequest(
            @Email @NotBlank String email,
            @NotBlank String fullName,
            @Size(min = 8) String password,
            @NotEmpty List<String> roles
    ) {
    }

    public record RolesRequest(@NotEmpty List<String> roles) {
    }

    /** Nom et/ou mot de passe. Les champs absents ou vides ne sont pas modifiés. */
    public record UpdateUserRequest(
            @Size(min = 2, max = 180) String fullName,
            @Size(min = 8, max = 100) String password
    ) {
    }

    public record RoleDto(String code, String label) {
    }

    private final UserAccountRepository users;
    private final RoleRepository roles;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;

    public UserAdminService(
            UserAccountRepository users,
            RoleRepository roles,
            PasswordEncoder passwordEncoder,
            AuditService audit
    ) {
        this.users = users;
        this.roles = roles;
        this.passwordEncoder = passwordEncoder;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public List<UserDto> list() {
        return users.findAllByOrderByFullNameAsc().stream().map(UserDto::of).toList();
    }

    @Transactional(readOnly = true)
    public List<RoleDto> roles() {
        return roles.findAll().stream().map(r -> new RoleDto(r.getCode(), r.getLabel())).toList();
    }

    @Transactional
    public UserDto create(CreateUserRequest req) {
        if (users.findByEmailIgnoreCase(req.email()).isPresent()) {
            throw new BusinessException("EMAIL_TAKEN", "Un compte existe déjà pour " + req.email());
        }
        UserAccount u = new UserAccount();
        u.setEmail(req.email().toLowerCase());
        u.setFullName(req.fullName());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setRoles(resolveRoles(req.roles()));
        users.save(u);
        audit.log("USER_CREATED", "User", u.getId(), u.getEmail() + " " + req.roles());
        return UserDto.of(u);
    }

    @Transactional
    public UserDto updateRoles(Long id, List<String> codes) {
        UserAccount u = find(id);
        u.setRoles(resolveRoles(codes));
        audit.log("USER_ROLES", "User", u.getId(), u.getEmail() + " " + codes);
        return UserDto.of(u);
    }

    @Transactional
    public UserDto update(Long id, UpdateUserRequest req) {
        UserAccount u = find(id);
        boolean touched = false;
        if (req.fullName() != null && !req.fullName().isBlank()) {
            u.setFullName(req.fullName().trim());
            touched = true;
        }
        if (req.password() != null && !req.password().isBlank()) {
            u.setPasswordHash(passwordEncoder.encode(req.password()));
            audit.log("USER_PASSWORD_RESET", "User", u.getId(), u.getEmail());
            touched = true;
        }
        if (!touched) {
            throw new BusinessException("NOTHING_TO_UPDATE", "Indiquez un nom ou un mot de passe");
        }
        if (req.fullName() != null && !req.fullName().isBlank()) {
            audit.log("USER_UPDATED", "User", u.getId(), u.getEmail() + " nom=" + u.getFullName());
        }
        return UserDto.of(u);
    }

    @Transactional
    public UserDto setActive(Long id, boolean active) {
        UserAccount u = find(id);
        if (!active && u.getEmail().equalsIgnoreCase(CurrentUser.email())) {
            throw new BusinessException("SELF_DISABLE", "Impossible de désactiver son propre compte");
        }
        u.setActive(active);
        audit.log(active ? "USER_ENABLED" : "USER_DISABLED", "User", u.getId(), u.getEmail());
        return UserDto.of(u);
    }

    private Set<Role> resolveRoles(List<String> codes) {
        List<Role> found = roles.findByCodeIn(codes);
        if (found.size() != new HashSet<>(codes).size()) {
            throw new IllegalArgumentException("Rôle inconnu dans " + codes);
        }
        return new HashSet<>(found);
    }

    private UserAccount find(Long id) {
        return users.findById(id).orElseThrow(() -> NotFoundException.of("Utilisateur", id));
    }
}
