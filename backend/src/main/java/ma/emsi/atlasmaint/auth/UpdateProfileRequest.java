package ma.emsi.atlasmaint.auth;

import jakarta.validation.constraints.Size;

/**
 * Mise à jour du profil connecté. Les champs absents ou vides ne sont pas modifiés.
 * Un nouveau mot de passe exige le mot de passe actuel.
 */
public record UpdateProfileRequest(
        @Size(min = 2, max = 180) String fullName,
        String currentPassword,
        @Size(min = 8, max = 100) String newPassword,
        String theme
) {
}
