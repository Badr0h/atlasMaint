package ma.emsi.atlasmaint.stock;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentModelRepository;
import ma.emsi.atlasmaint.audit.AuditService;
import ma.emsi.atlasmaint.common.BusinessException;
import ma.emsi.atlasmaint.common.NotFoundException;
import ma.emsi.atlasmaint.notification.NotificationService;
import ma.emsi.atlasmaint.security.CurrentUser;
import ma.emsi.atlasmaint.stock.StockRepositories.SparePartRepository;
import ma.emsi.atlasmaint.stock.StockRepositories.StockMovementRepository;
import ma.emsi.atlasmaint.workorder.WorkOrder;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StockService {

    public record PartDto(
            Long id, String reference, String name, String modelLabel, Long modelId,
            BigDecimal unitCost, int quantityOnHand, int minQuantity, boolean belowThreshold
    ) {
        static PartDto of(SparePart p) {
            return new PartDto(p.getId(), p.getReference(), p.getName(),
                    p.getModel() == null ? null : p.getModel().label(),
                    p.getModel() == null ? null : p.getModel().getId(),
                    p.getUnitCost(), p.getQuantityOnHand(), p.getMinQuantity(), p.isBelowThreshold());
        }
    }

    public record MovementDto(
            Long id, String partReference, String direction, int quantity, BigDecimal unitCost,
            String workOrderReference, String userName, Instant createdAt
    ) {
        static MovementDto of(StockMovement m) {
            return new MovementDto(m.getId(), m.getPart().getReference(), m.getDirection().name(), m.getQuantity(),
                    m.getUnitCost(), m.getWorkOrder() == null ? null : m.getWorkOrder().getReference(),
                    m.getUser() == null ? null : m.getUser().getFullName(), m.getCreatedAt());
        }
    }

    public record PartRequest(
            @NotBlank String reference, @NotBlank String name, Long modelId,
            @NotNull BigDecimal unitCost, @Min(0) int quantityOnHand, @Min(0) int minQuantity
    ) {
    }

    public record RestockRequest(@Min(1) int quantity) {
    }

    private final SparePartRepository parts;
    private final StockMovementRepository movements;
    private final EquipmentModelRepository models;
    private final AuditService audit;
    private final NotificationService notifications;

    public StockService(
            SparePartRepository parts,
            StockMovementRepository movements,
            EquipmentModelRepository models,
            AuditService audit,
            NotificationService notifications
    ) {
        this.parts = parts;
        this.movements = movements;
        this.models = models;
        this.audit = audit;
        this.notifications = notifications;
    }

    @Transactional(readOnly = true)
    public List<PartDto> listParts() {
        return parts.findAllByOrderByReferenceAsc().stream().map(PartDto::of).toList();
    }

    @Transactional(readOnly = true)
    public List<MovementDto> latestMovements() {
        return movements.findTop100ByOrderByCreatedAtDesc().stream().map(MovementDto::of).toList();
    }

    @Transactional
    public PartDto createPart(PartRequest req) {
        SparePart p = new SparePart();
        p.setReference(req.reference());
        p.setName(req.name());
        p.setUnitCost(req.unitCost());
        p.setQuantityOnHand(req.quantityOnHand());
        p.setMinQuantity(req.minQuantity());
        p.setModel(req.modelId() == null ? null : models.findById(req.modelId())
                .orElseThrow(() -> NotFoundException.of("Modèle", req.modelId())));
        parts.save(p);
        audit.log("PART_CREATED", "SparePart", p.getId(), p.getReference());
        return PartDto.of(p);
    }

    @Transactional
    public PartDto restock(Long partId, int quantity) {
        SparePart p = find(partId);
        p.setQuantityOnHand(p.getQuantityOnHand() + quantity);
        record(p, null, StockMovement.Direction.IN, quantity);
        audit.log("STOCK_IN", "SparePart", p.getId(), p.getReference() + " +" + quantity);
        return PartDto.of(p);
    }

    /** Sortie de stock liée à une intervention ; renvoie le coût de la sortie. */
    @Transactional
    public BigDecimal consume(Long partId, int quantity, WorkOrder workOrder) {
        SparePart p = find(partId);
        if (quantity <= 0) {
            throw new IllegalArgumentException("Quantité invalide pour " + p.getReference());
        }
        if (p.getQuantityOnHand() < quantity) {
            throw new BusinessException("STOCK_INSUFFICIENT",
                    "Stock insuffisant pour " + p.getReference() + " (disponible : " + p.getQuantityOnHand() + ")");
        }
        p.setQuantityOnHand(p.getQuantityOnHand() - quantity);
        record(p, workOrder, StockMovement.Direction.OUT, quantity);
        audit.log("STOCK_OUT", "SparePart", p.getId(),
                p.getReference() + " -" + quantity + " (" + workOrder.getReference() + ")");
        if (p.isBelowThreshold()) {
            notifications.toRole(NotificationService.MANAGERS, "STOCK_LOW",
                    "Stock sous le seuil : " + p.getReference() + " (" + p.getQuantityOnHand() + "/" + p.getMinQuantity() + ")",
                    "/stock?part=" + p.getId());
        }
        return p.getUnitCost().multiply(BigDecimal.valueOf(quantity));
    }

    private void record(SparePart p, WorkOrder workOrder, StockMovement.Direction direction, int quantity) {
        StockMovement m = new StockMovement();
        m.setPart(p);
        m.setWorkOrder(workOrder);
        m.setDirection(direction);
        m.setQuantity(quantity);
        m.setUnitCost(p.getUnitCost());
        m.setUser(CurrentUser.get());
        movements.save(m);
    }

    private SparePart find(Long id) {
        return parts.findById(id).orElseThrow(() -> NotFoundException.of("Pièce", id));
    }
}
