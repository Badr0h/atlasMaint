package ma.emsi.atlasmaint.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashMap;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;

/**
 * Matrice des rôles du CDC §4 vérifiée côté API (le masquage du menu front n'est qu'ergonomique).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RoleAccessIntegrationTest {

    @Autowired
    private MockMvc mvc;

    private final Map<String, String> tokens = new HashMap<>();

    @BeforeEach
    void login() throws Exception {
        for (String who : new String[] {"technicien", "responsable", "direction", "admin"}) {
            String json = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                            .content("{\"email\":\"" + who + "@atlasmaint.local\",\"password\":\"AtlasMaint2026!\"}"))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            tokens.put(who, "Bearer " + json.replaceAll("(?s).*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1"));
        }
    }

    @Test
    void anonymousIsRejected() throws Exception {
        mvc.perform(get("/api/work-orders")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/assistant/status")).andExpect(status().isUnauthorized());
    }

    @Test
    void directionOnlySeesDashboards() throws Exception {
        expect("direction", "/api/work-orders", status().isForbidden());
        expect("direction", "/api/assets/equipments", status().isForbidden());
        expect("direction", "/api/assistant/status", status().isForbidden());
        expect("direction", "/api/audit", status().isForbidden());
        expect("direction", "/api/admin/users", status().isForbidden());
        expect("direction", "/api/redundancy/groups", status().isOk());
    }

    @Test
    void technicianWorksOnTheFieldOnly() throws Exception {
        expect("technicien", "/api/assets/equipments", status().isOk());
        expect("technicien", "/api/stock/parts", status().isOk());
        expect("technicien", "/api/preventive/plans", status().isOk());
        expect("technicien", "/api/kpis", status().isForbidden());
        expect("technicien", "/api/audit", status().isForbidden());
        expect("technicien", "/api/admin/users", status().isForbidden());
        expect("technicien", "/api/admin/knowledge/documents", status().isForbidden());
        mvc.perform(post("/api/preventive/run").header("Authorization", tokens.get("technicien")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/work-orders/1/assign").header("Authorization", tokens.get("technicien"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"assigneeId\":1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void managerManagesButDoesNotAdministrate() throws Exception {
        expect("responsable", "/api/audit", status().isOk());
        expect("responsable", "/api/redundancy/overrides", status().isOk());
        expect("responsable", "/api/admin/users", status().isForbidden());
        mvc.perform(post("/api/preventive/run").header("Authorization", tokens.get("responsable")))
                .andExpect(status().isOk());
    }

    @Test
    void onlyTheManagerMayOverrideRedundancy() throws Exception {
        expect("admin", "/api/admin/users", status().isOk());
        expect("admin", "/api/admin/knowledge/documents", status().isOk());
        mvc.perform(post("/api/work-orders/1/override").header("Authorization", tokens.get("admin"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"justification\":\"Justification suffisamment longue\"}"))
                .andExpect(status().isForbidden());
    }

    private void expect(String who, String path, ResultMatcher matcher) throws Exception {
        mvc.perform(get(path).header("Authorization", tokens.get(who))).andExpect(matcher);
    }
}
