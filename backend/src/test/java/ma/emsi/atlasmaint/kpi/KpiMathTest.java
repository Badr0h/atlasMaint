package ma.emsi.atlasmaint.kpi;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class KpiMathTest {

    @Test
    void reliabilityFormulasFollowTheirDefinitions() {
        double calendar = 10 * 720;
        double downtime = 36;
        int failures = 6;

        assertThat(KpiMath.mtbf(calendar, downtime, failures)).isEqualTo(1194.0);
        assertThat(KpiMath.mttr(downtime, failures)).isEqualTo(6.0);
        assertThat(KpiMath.availabilityPct(calendar, downtime)).isEqualTo(99.5);
    }

    @Test
    void noFailureMeansNoMeanTimeRatherThanZero() {
        assertThat(KpiMath.mtbf(720, 0, 0)).isNull();
        assertThat(KpiMath.mttr(0, 0)).isNull();
        assertThat(KpiMath.availabilityPct(720, 0)).isEqualTo(100.0);
    }

    @Test
    void boundsAreRespected() {
        assertThat(KpiMath.availabilityPct(10, 50)).isZero();
        assertThat(KpiMath.availabilityPct(0, 0)).isEqualTo(100.0);
        assertThat(KpiMath.ratioPct(1, 3)).isEqualTo(33.3);
        assertThat(KpiMath.ratioPct(0, 0)).isZero();
    }
}
