package ma.emsi.atlasmaint.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class LoginAttemptServiceTest {

    @Test
    void locksAfterRepeatedFailuresAndResetsOnSuccess() {
        LoginAttemptService attempts = new LoginAttemptService();
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES - 1; i++) {
            attempts.failed("User@Atlas.local");
        }
        assertThat(attempts.isLocked("user@atlas.local")).isFalse();

        attempts.failed("user@atlas.local ");
        assertThat(attempts.isLocked("USER@atlas.local")).isTrue();

        attempts.succeeded("user@atlas.local");
        assertThat(attempts.isLocked("user@atlas.local")).isFalse();
    }
}
