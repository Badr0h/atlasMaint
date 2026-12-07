package ma.emsi.atlasmaint.auth;

import jakarta.validation.Valid;
import ma.emsi.atlasmaint.security.UserAccountDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    @GetMapping("/me")
    public MeResponse me(@AuthenticationPrincipal UserAccountDetails details) {
        return authService.me(details);
    }

    @PatchMapping("/me")
    public MeResponse updateMe(
            @AuthenticationPrincipal UserAccountDetails details,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return authService.updateProfile(details, request);
    }
}
