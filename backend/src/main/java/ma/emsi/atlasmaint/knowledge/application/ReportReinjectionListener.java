package ma.emsi.atlasmaint.knowledge.application;

import java.nio.charset.StandardCharsets;
import ma.emsi.atlasmaint.common.DomainEvents.WorkOrderClosed;
import ma.emsi.atlasmaint.knowledge.KnowledgeProperties;
import ma.emsi.atlasmaint.knowledge.application.IndexKnowledgeDocumentUseCase.IndexCommand;
import ma.emsi.atlasmaint.knowledge.domain.model.KnowledgeDocument;
import ma.emsi.atlasmaint.workorder.Intervention;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.InterventionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * CDC FB6 : chaque rapport d'intervention clôturé rejoint la base de connaissances.
 */
@Component
public class ReportReinjectionListener {

    private static final Logger log = LoggerFactory.getLogger(ReportReinjectionListener.class);

    private record Report(String fileName, String title, Long modelId, Long workOrderId, String text) {
    }

    private final InterventionRepository interventions;
    private final IndexKnowledgeDocumentUseCase indexer;
    private final KnowledgeProperties props;
    private final TransactionTemplate tx;

    public ReportReinjectionListener(
            InterventionRepository interventions,
            IndexKnowledgeDocumentUseCase indexer,
            KnowledgeProperties props,
            TransactionTemplate tx
    ) {
        this.interventions = interventions;
        this.indexer = indexer;
        this.props = props;
        this.tx = tx;
    }

    @Async
    @TransactionalEventListener
    public void onClosed(WorkOrderClosed event) {
        if (!props.isEnabled()) {
            return;
        }
        try {
            Report report = tx.execute(status -> interventions.findByWorkOrderId(event.workOrderId())
                    .map(ReportReinjectionListener::toReport).orElse(null));
            if (report == null) {
                return;
            }
            indexer.index(new IndexCommand(report.title(), "INTERVENTION_REPORT", report.fileName(), report.modelId(),
                    KnowledgeDocument.Source.REPORT, report.workOrderId(), report.text().getBytes(StandardCharsets.UTF_8)));
        } catch (RuntimeException ex) {
            log.warn("Réinjection du rapport OT #{} impossible : {}", event.workOrderId(), ex.getMessage());
        }
    }

    private static Report toReport(Intervention i) {
        WorkOrder w = i.getWorkOrder();
        String text = """
                RAPPORT D'INTERVENTION %s
                Équipement : %s (%s), modèle %s
                Type : %s - %s
                Symptômes : %s
                Cause : %s
                Actions réalisées : %s
                Durée : %s h
                """.formatted(w.getReference(), w.getEquipment().getCode(), w.getEquipment().getName(),
                w.getEquipment().getModel().label(), w.getType(), w.getTitle(),
                w.getDescription() == null ? w.getTitle() : w.getDescription(),
                i.getFailureCode() == null ? "non codifiée" : i.getFailureCode().getCode() + " - " + i.getFailureCode().getLabel(),
                i.getReport(), i.getLaborHours());
        return new Report("Rapport_" + w.getReference() + ".txt", "Rapport d'intervention " + w.getReference(),
                w.getEquipment().getModel().getId(), w.getId(), text);
    }
}
