package ma.emsi.atlasmaint.knowledge.application;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class QuestionIntentTest {

    @Test
    void detectsEntitiesAndOperationalTopics() {
        assertThat(QuestionIntent.detect("Quel est l'état du groupe CRAH-SI2 ?"))
                .contains(new QuestionIntent.Hit(QuestionIntent.Kind.GROUP, "CRAH-SI2"));
        assertThat(QuestionIntent.detect("Combien d'OT sont en retard ?"))
                .extracting(QuestionIntent.Hit::kind)
                .contains(QuestionIntent.Kind.OVERDUE);
        assertThat(QuestionIntent.detect("La référence FILT-HUILE-C32 est-elle sous le seuil ?"))
                .extracting(QuestionIntent.Hit::kind)
                .contains(QuestionIntent.Kind.PART, QuestionIntent.Kind.STOCK);
        assertThat(QuestionIntent.detect("Quel est le MTBF du parc ce mois-ci ?"))
                .extracting(QuestionIntent.Hit::kind)
                .contains(QuestionIntent.Kind.KPI);
    }

    @Test
    void procedureQuestionsDoNotRequestLiveData() {
        assertThat(QuestionIntent.needsLiveData(QuestionIntent.detect(
                "Combien de filtres G4 contient une unité Liebert CRV ?"))).isFalse();
        assertThat(QuestionIntent.needsLiveData(QuestionIntent.detect(
                "Comment remplacer les filtres G4 et à quelle perte de charge ?"))).isFalse();
        assertThat(QuestionIntent.needsLiveData(QuestionIntent.detect(
                "Quelle est la capitale de l'Australie ?"))).isFalse();
    }
}
