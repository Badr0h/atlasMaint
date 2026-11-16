package ma.emsi.atlasmaint.auth;

import java.util.List;

public record AuthResponse(
        String token,
        String tokenType,
        String email,
        String fullName,
        List<String> roles
) {
}
