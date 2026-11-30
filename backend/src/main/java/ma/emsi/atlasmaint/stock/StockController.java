package ma.emsi.atlasmaint.stock;

import jakarta.validation.Valid;
import java.util.List;
import ma.emsi.atlasmaint.security.Roles;
import ma.emsi.atlasmaint.stock.StockService.MovementDto;
import ma.emsi.atlasmaint.stock.StockService.PartDto;
import ma.emsi.atlasmaint.stock.StockService.PartRequest;
import ma.emsi.atlasmaint.stock.StockService.RestockRequest;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/stock")
public class StockController {

    private final StockService service;

    public StockController(StockService service) {
        this.service = service;
    }

    @GetMapping("/parts")
    @PreAuthorize(Roles.FIELD)
    public List<PartDto> parts() {
        return service.listParts();
    }

    @PostMapping("/parts")
    @PreAuthorize(Roles.MANAGE)
    @ResponseStatus(HttpStatus.CREATED)
    public PartDto create(@Valid @RequestBody PartRequest req) {
        return service.createPart(req);
    }

    @PostMapping("/parts/{id}/restock")
    @PreAuthorize(Roles.MANAGE)
    public PartDto restock(@PathVariable Long id, @Valid @RequestBody RestockRequest req) {
        return service.restock(id, req.quantity());
    }

    @GetMapping("/movements")
    @PreAuthorize(Roles.FIELD)
    public List<MovementDto> movements() {
        return service.latestMovements();
    }
}
