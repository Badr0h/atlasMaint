package ma.emsi.atlasmaint.redundancy;

import static org.assertj.core.api.Assertions.assertThat;

import ma.emsi.atlasmaint.redundancy.RedundancyRule.Decision;
import ma.emsi.atlasmaint.redundancy.RedundancyRule.Verdict;
import org.junit.jupiter.api.Test;

class RedundancyRuleTest {

    @Test
    void verdictIsGreenWhenMoreThanRequiredRemain() {
        assertThat(RedundancyRule.verdict(6, 5)).isEqualTo(Verdict.VERT);
    }

    @Test
    void verdictIsOrangeWhenExactlyRequiredRemain() {
        assertThat(RedundancyRule.verdict(5, 5)).isEqualTo(Verdict.ORANGE);
    }

    @Test
    void verdictIsRedWhenBelowRequired() {
        assertThat(RedundancyRule.verdict(4, 5)).isEqualTo(Verdict.ROUGE);
    }

    @Test
    void orangeNeedsExplicitConfirmation() {
        assertThat(RedundancyRule.decide(Verdict.ORANGE, false, false)).isEqualTo(Decision.NEEDS_CONFIRMATION);
        assertThat(RedundancyRule.decide(Verdict.ORANGE, true, false)).isEqualTo(Decision.ALLOW);
    }

    @Test
    void redIsBlockedEvenWhenConfirmedWithoutOverride() {
        assertThat(RedundancyRule.decide(Verdict.ROUGE, true, false)).isEqualTo(Decision.BLOCKED);
    }

    @Test
    void redIsAllowedOnlyWithManagerOverride() {
        assertThat(RedundancyRule.decide(Verdict.ROUGE, false, true)).isEqualTo(Decision.ALLOW);
    }

    @Test
    void greenAlwaysAllowed() {
        assertThat(RedundancyRule.decide(Verdict.VERT, false, false)).isEqualTo(Decision.ALLOW);
    }
}
