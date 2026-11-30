package ma.emsi.atlasmaint.asset;

import jakarta.validation.Valid;
import java.util.List;
import ma.emsi.atlasmaint.asset.AssetDtos.EquipmentDetail;
import ma.emsi.atlasmaint.asset.AssetDtos.EquipmentDto;
import ma.emsi.atlasmaint.asset.AssetDtos.EquipmentRequest;
import ma.emsi.atlasmaint.asset.AssetDtos.GroupRequest;
import ma.emsi.atlasmaint.asset.AssetDtos.ModelDto;
import ma.emsi.atlasmaint.asset.AssetDtos.StatusRequest;
import ma.emsi.atlasmaint.asset.AssetDtos.ZoneDto;
import ma.emsi.atlasmaint.security.Roles;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assets")
public class AssetController {

    private final AssetService service;

    public AssetController(AssetService service) {
        this.service = service;
    }

    @GetMapping("/equipments")
    @PreAuthorize(Roles.FIELD)
    public List<EquipmentDto> equipments() {
        return service.listEquipments();
    }

    @GetMapping("/equipments/{id}")
    @PreAuthorize(Roles.FIELD)
    public EquipmentDetail equipment(@PathVariable Long id) {
        return service.detail(id);
    }

    @PostMapping("/equipments")
    @PreAuthorize(Roles.ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    public EquipmentDto create(@Valid @RequestBody EquipmentRequest req) {
        return service.create(req);
    }

    @PutMapping("/equipments/{id}")
    @PreAuthorize(Roles.ADMIN)
    public EquipmentDto update(@PathVariable Long id, @Valid @RequestBody EquipmentRequest req) {
        return service.update(id, req);
    }

    /** Déclaration de panne ou remise en service. */
    @PatchMapping("/equipments/{id}/status")
    @PreAuthorize(Roles.FIELD)
    public EquipmentDto status(@PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return service.changeStatus(id, req.status(), req.reason());
    }

    @GetMapping("/zones")
    @PreAuthorize(Roles.FIELD)
    public List<ZoneDto> zones() {
        return service.listZones();
    }

    @GetMapping("/models")
    @PreAuthorize(Roles.FIELD)
    public List<ModelDto> models() {
        return service.listModels();
    }

    @PostMapping("/groups")
    @PreAuthorize(Roles.ADMIN)
    @ResponseStatus(HttpStatus.CREATED)
    public Long createGroup(@Valid @RequestBody GroupRequest req) {
        return service.saveGroup(null, req).getId();
    }

    @PutMapping("/groups/{id}")
    @PreAuthorize(Roles.ADMIN)
    public Long updateGroup(@PathVariable Long id, @Valid @RequestBody GroupRequest req) {
        return service.saveGroup(id, req).getId();
    }
}
