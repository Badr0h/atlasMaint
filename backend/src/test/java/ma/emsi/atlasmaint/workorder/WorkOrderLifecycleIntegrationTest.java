package ma.emsi.atlasmaint.workorder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ma.emsi.atlasmaint.asset.AssetRepositories.EquipmentRepository;
import ma.emsi.atlasmaint.asset.Equipment;
import ma.emsi.atlasmaint.stock.StockRepositories.SparePartRepository;
import ma.emsi.atlasmaint.workorder.WorkOrderRepositories.FailureCodeRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/**
 * Cycle de vie complet sur un équipement hors groupe : création, démarrage, clôture avec code panne et pièce.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkOrderLifecycleIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private EquipmentRepository equipments;

    @Autowired
    private FailureCodeRepository failureCodes;

    @Autowired
    private SparePartRepository parts;

    @Test
    void createStartCloseConsumesStockAndRestoresEquipment() throws Exception {
        String tech = login("technicien@atlasmaint.local");
        Long equipmentId = equipments.findByCode("CRAH-90").orElseThrow().getId();
        var part = parts.findAll().stream().filter(p -> p.getReference().equals("VENT-EC-CRV")).findFirst().orElseThrow();
        int stockBefore = part.getQuantityOnHand();

        String created = mvc.perform(post("/api/work-orders").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentId":%d,"type":"CORRECTIVE","priority":"HIGH",
                                 "title":"Ventilateur bruyant","requiresOutage":true}
                                """.formatted(equipmentId)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("CREATED"))
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(created.replaceAll("(?s)^\\{\"id\":(\\d+).*", "$1"));

        mvc.perform(post("/api/work-orders/" + id + "/start").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        assertThat(equipments.findById(equipmentId).orElseThrow().getStatus()).isEqualTo(Equipment.Status.IN_MAINTENANCE);

        mvc.perform(post("/api/work-orders/" + id + "/close").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"report\":\"Roulement remplacé, essais conformes\",\"parts\":[]}"))
                .andExpect(status().isBadRequest());

        Long codeId = failureCodes.findAll().getFirst().getId();
        mvc.perform(post("/api/work-orders/" + id + "/close").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"failureCodeId":%d,"report":"Ventilateur EC remplacé, essais conformes",
                                 "parts":[{"partId":%d,"quantity":1}]}
                                """.formatted(codeId, part.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workOrder.status").value("DONE"))
                .andExpect(jsonPath("$.intervention.failureCode").value("CLIM-VENTIL"))
                .andExpect(jsonPath("$.intervention.partsCost").value(8900.0));

        assertThat(equipments.findById(equipmentId).orElseThrow().getStatus()).isEqualTo(Equipment.Status.OPERATIONAL);
        assertThat(parts.findById(part.getId()).orElseThrow().getQuantityOnHand()).isEqualTo(stockBefore - 1);

        mvc.perform(get("/api/assets/equipments/" + equipmentId).header("Authorization", tech))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.history[0].failureCode").value("CLIM-VENTIL"));
    }

    @Test
    void assignmentNamesBothPeopleAndCloseReachesTheManager() throws Exception {
        String manager = login("responsable@atlasmaint.local");
        String tech = login("technicien@atlasmaint.local");
        String techs = mvc.perform(get("/api/technicians").header("Authorization", manager))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        var matcher = java.util.regex.Pattern
                .compile("\"id\"\\s*:\\s*(\\d+)\\s*,\\s*\"fullName\"\\s*:\\s*\"Karim Technicien\"")
                .matcher(techs);
        assertThat(matcher.find()).isTrue();
        long techId = Long.parseLong(matcher.group(1));
        Long equipmentId = equipments.findByCode("CRAH-90").orElseThrow().getId();

        String created = mvc.perform(post("/api/work-orders").header("Authorization", manager)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentId":%d,"type":"PREVENTIVE","priority":"LOW",
                                 "title":"Contrôle filtre","requiresOutage":false}
                                """.formatted(equipmentId)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = Long.parseLong(created.replaceAll("(?s)^\\{\"id\":(\\d+).*", "$1"));

        mvc.perform(post("/api/work-orders/" + id + "/assign").header("Authorization", manager)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assigneeId\":" + techId + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assigneeName").value("Karim Technicien"))
                .andExpect(jsonPath("$.assignedByName").value("Sara Responsable"));

        mvc.perform(get("/api/notifications").header("Authorization", tech))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].kind").value("WO_ASSIGNED"))
                .andExpect(jsonPath("$.items[0].message").value(org.hamcrest.Matchers.containsString("Sara Responsable")));

        mvc.perform(post("/api/work-orders/" + id + "/start").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isOk());
        mvc.perform(post("/api/work-orders/" + id + "/close").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"report\":\"Filtre contrôlé, rien à signaler\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.workOrder.assignedByName").value("Sara Responsable"));

        mvc.perform(get("/api/notifications").header("Authorization", manager))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].kind").value("WO_CLOSED"))
                .andExpect(jsonPath("$.items[0].message").value(org.hamcrest.Matchers.containsString("Karim Technicien")));
    }

    private String login(String email) throws Exception {
        String json = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"AtlasMaint2026!\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.replaceAll("(?s).*\"token\"\\s*:\\s*\"([^\"]+)\".*", "$1");
    }
}
