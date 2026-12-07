package ma.emsi.atlasmaint.auth;

import java.time.Instant;
import java.util.List;
import ma.emsi.atlasmaint.user.Role;
import ma.emsi.atlasmaint.user.UserAccount;

public record MeResponse(
        Long id,
        String email,
        String fullName,
        List<String> roles,
        Instant createdAt,
        String theme
) {

    public static MeResponse of(UserAccount user) {
        List<String> roles = user.getRoles().stream().map(Role::getCode).sorted().toList();
        return new MeResponse(user.getId(), user.getEmail(), user.getFullName(), roles, user.getCreatedAt(), user.getTheme());
    }
}
