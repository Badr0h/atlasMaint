package ma.emsi.atlasmaint.auth;

import java.util.List;
import java.util.Locale;
import java.util.Set;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.security.JwtService;
import ma.emsi.atlasmaint.security.UserAccountDetails;
import ma.emsi.atlasmaint.user.Role;
import ma.emsi.atlasmaint.user.UserAccount;
import ma.emsi.atlasmaint.user.UserAccountRepository;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final Set<String> THEMES = Set.of("LIGHT", "DARK");

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final LoginAttemptService attempts;
    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AuditService audit;

    public AuthService(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            LoginAttemptService attempts,
            UserAccountRepository users,
            PasswordEncoder passwordEncoder,
            AuditService audit
    ) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.attempts = attempts;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.audit = audit;
    }

    public AuthResponse login(LoginRequest request) {
        if (attempts.isLocked(request.email())) {
            throw new BusinessException("LOGIN_LOCKED",
                    "Trop de tentatives échouées : réessayez dans quelques minutes.");
        }
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        } catch (AuthenticationException ex) {
            attempts.failed(request.email());
            throw ex;
        }
        attempts.succeeded(request.email());
        UserAccountDetails details = (UserAccountDetails) authentication.getPrincipal();
        UserAccount user = details.getUser();
        List<String> roles = user.getRoles().stream().map(Role::getCode).sorted().toList();
        String token = jwtService.generateToken(user.getEmail(), roles);
        return new AuthResponse(token, "Bearer", user.getId(), user.getEmail(), user.getFullName(), roles, user.getTheme());
    }

    public MeResponse me(UserAccountDetails details) {
        return MeResponse.of(details.getUser());
    }

    @Transactional
    public MeResponse updateProfile(UserAccountDetails details, UpdateProfileRequest req) {
        UserAccount user = users.findById(details.getUser().getId())
                .orElseThrow(() -> new BusinessException("USER_GONE", "Compte introuvable"));

        if (req.fullName() != null && !req.fullName().isBlank()) {
            user.setFullName(req.fullName().trim());
        }

        if (req.theme() != null && !req.theme().isBlank()) {
            String theme = req.theme().trim().toUpperCase(Locale.ROOT);
            if (!THEMES.contains(theme)) {
                throw new BusinessException("INVALID_THEME", "Thème inconnu : utilisez LIGHT ou DARK");
            }
            user.setTheme(theme);
        }

        boolean changingPassword = req.newPassword() != null && !req.newPassword().isBlank();
        if (changingPassword) {
            if (req.currentPassword() == null || req.currentPassword().isBlank()) {
                throw new BusinessException("CURRENT_PASSWORD_REQUIRED", "Indiquez le mot de passe actuel");
            }
            if (!passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
                throw new BusinessException("BAD_PASSWORD", "Mot de passe actuel incorrect");
            }
            user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
            audit.log("PASSWORD_CHANGED", "User", user.getId(), user.getEmail());
        }

        details.getUser().setFullName(user.getFullName());
        details.getUser().setTheme(user.getTheme());
        if (changingPassword) {
            details.getUser().setPasswordHash(user.getPasswordHash());
        }
        return MeResponse.of(user);
    }
}
