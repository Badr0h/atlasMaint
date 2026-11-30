package ma.emsi.atlasmaint.redundancy;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Groupe de test CRAH-SI2 : trois unités pour deux nécessaires.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class GuardFlowIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private EquipmentRepository equipments;

    @Test
    void orangeThenRedThenManagerOverride() throws Exception {
        String tech = login("technicien@atlasmaint.local");
        String manager = login("responsable@atlasmaint.local");
        String direction = login("direction@atlasmaint.local");

        mvc.perform(get("/api/work-orders").header("Authorization", direction))
                .andExpect(status().isForbidden());

        long first = createOutageOrder(tech, "CRAH-12");
        mvc.perform(post("/api/work-orders/" + first + "/start").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REDUNDANCY_WARNING"))
                .andExpect(jsonPath("$.details.evaluation.verdict").value("ORANGE"));
        mvc.perform(post("/api/work-orders/" + first + "/start").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"confirmWarning\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.guardVerdict").value("ORANGE"));

        long second = createOutageOrder(tech, "CRAH-11");
        mvc.perform(post("/api/work-orders/" + second + "/start").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"confirmWarning\":true}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("REDUNDANCY_BLOCKED"));

        String justification = "{\"justification\":\"Intervention urgente validée avec l'exploitation, charge réduite\"}";
        mvc.perform(post("/api/work-orders/" + second + "/override").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON).content(justification))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/work-orders/" + second + "/override").header("Authorization", manager)
                        .contentType(MediaType.APPLICATION_JSON).content(justification))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.guardVerdict").value("ROUGE"));

        mvc.perform(get("/api/redundancy/groups").header("Authorization", manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].state").value("ROUGE"));
        mvc.perform(get("/api/audit").header("Authorization", manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.action == 'REDUNDANCY_OVERRIDE')]").exists())
                .andExpect(jsonPath("$[?(@.action == 'GUARD_BLOCKED')]").exists());
    }

    private long createOutageOrder(String token, String code) throws Exception {
        Long equipmentId = equipments.findByCode(code).orElseThrow().getId();
        String body = """
                {"equipmentId":%d,"type":"CORRECTIVE","priority":"HIGH","title":"Test %s","requiresOutage":true}
                """.formatted(equipmentId, code);
        String json = mvc.perform(post("/api/work-orders").header("Authorization", token)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return Long.parseLong(json.replaceAll("(?s)^\\{\"id\":(\\d+).*", "$1"));
    }

    private String login(String email) throws Exception {
        String json = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"AtlasMaint2026!\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll("(?s).*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }
}
