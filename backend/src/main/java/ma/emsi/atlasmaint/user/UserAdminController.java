package ma.emsi.atlasmaint.user;

import jakarta.validation.Valid;
import java.util.List;
import ma.emsi.atlasmaint.security.Roles;
import ma.emsi.atlasmaint.user.UserAdminService.CreateUserRequest;
import ma.emsi.atlasmaint.user.UserAdminService.RoleDto;
import ma.emsi.atlasmaint.user.UserAdminService.RolesRequest;
import ma.emsi.atlasmaint.user.UserAdminService.UpdateUserRequest;
import ma.emsi.atlasmaint.user.UserAdminService.UserDto;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize(Roles.ADMIN)
public class UserAdminController {

    private final UserAdminService service;

    public UserAdminController(UserAdminService service) {
        this.service = service;
    }

    @GetMapping
    public List<UserDto> list() {
        return service.list();
    }

    @GetMapping("/roles")
    public List<RoleDto> roles() {
        return service.roles();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserDto create(@Valid @RequestBody CreateUserRequest req) {
        return service.create(req);
    }

    @PutMapping("/{id}/roles")
    public UserDto roles(@PathVariable Long id, @Valid @RequestBody RolesRequest req) {
        return service.updateRoles(id, req.roles());
    }

    @PutMapping("/{id}")
    public UserDto update(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest req) {
        return service.update(id, req);
    }

    @PatchMapping("/{id}")
    public UserDto active(@PathVariable Long id, @RequestParam boolean active) {
        return service.setActive(id, active);
    }
}
