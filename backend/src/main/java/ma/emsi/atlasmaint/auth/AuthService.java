package ma.emsi.atlasmaint.auth;

import java.util.List;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.security.JwtService;
import ma.emsi.atlasmaint.security.UserAccountDetails;
import ma.emsi.atlasmaint.user.Role;
import ma.emsi.atlasmaint.user.UserAccount;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final LoginAttemptService attempts;

    public AuthService(AuthenticationManager authenticationManager, JwtService jwtService, LoginAttemptService attempts) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.attempts = attempts;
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
        return new AuthResponse(token, "Bearer", user.getEmail(), user.getFullName(), roles);
    }

    public MeResponse me(UserAccountDetails details) {
        UserAccount user = details.getUser();
        List<String> roles = user.getRoles().stream().map(Role::getCode).sorted().toList();
        return new MeResponse(user.getId(), user.getEmail(), user.getFullName(), roles);
    }
}
