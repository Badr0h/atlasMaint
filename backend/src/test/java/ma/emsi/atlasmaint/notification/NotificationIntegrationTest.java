package ma.emsi.atlasmaint.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ma.emsi.atlasmaint.notification.NotificationService.Inbox;
import ma.emsi.atlasmaint.notification.NotificationService.NotificationDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NotificationIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private NotificationService notifications;

    @Autowired
    private ObjectMapper json;

    @Test
    void roleNotificationsAreFannedOutAndReadStateIsPersonal() throws Exception {
        String manager = token("responsable");
        String technician = token("technicien");
        long before = inbox(manager).unread();

        notifications.toRole(NotificationService.MANAGERS, "STOCK_LOW", "Stock sous le seuil : TEST", "/stock?part=1");

        Inbox managerInbox = inbox(manager);
        assertThat(managerInbox.unread()).isEqualTo(before + 1);
        NotificationDto latest = managerInbox.items().getFirst();
        assertThat(latest.message()).isEqualTo("Stock sous le seuil : TEST");
        assertThat(latest.link()).isEqualTo("/stock?part=1");
        assertThat(inbox(technician).items()).noneMatch(n -> n.message().equals("Stock sous le seuil : TEST"));

        mvc.perform(post("/api/notifications/" + latest.id() + "/read").header("Authorization", technician))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/notifications/" + latest.id() + "/read").header("Authorization", manager))
                .andExpect(status().isNoContent());
        assertThat(inbox(manager).unread()).isEqualTo(before);

        notifications.toUser(userId(manager), "WO_ASSIGNED", "OT test", "/ordres?wo=1");
        mvc.perform(post("/api/notifications/read-all").header("Authorization", manager)).andExpect(status().isOk());
        assertThat(inbox(manager).unread()).isZero();
    }

    @Test
    void streamOpensAnAsyncEventStream() throws Exception {
        mvc.perform(get("/api/stream").header("Authorization", token("technicien")).accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(status().isOk())
                .andExpect(request().asyncStarted());
        mvc.perform(get("/api/stream")).andExpect(status().isUnauthorized());
    }

    private Inbox inbox(String token) throws Exception {
        String body = mvc.perform(get("/api/notifications").header("Authorization", token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return json.readValue(body, Inbox.class);
    }

    private Long userId(String token) throws Exception {
        String body = mvc.perform(get("/api/auth/me").header("Authorization", token))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body).get("id").asLong();
    }

    private String token(String who) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + who + "@atlasmaint.local\",\"password\":\"AtlasMaint2026!\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("token").asString();
    }
}
