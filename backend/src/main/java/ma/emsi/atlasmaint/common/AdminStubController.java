package ma.emsi.atlasmaint.common;

import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AdminStubController {

    @GetMapping("/ping")
    public Map<String, String> ping() {
        return Map.of("scope", "ADMIN", "message", "ok");
    }
}
