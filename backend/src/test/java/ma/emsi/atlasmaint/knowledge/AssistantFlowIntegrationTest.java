package ma.emsi.atlasmaint.knowledge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import ma.emsi.atlasmaint.knowledge.application.AssistantJobService.AssistantEvent;
import ma.emsi.atlasmaint.knowledge.domain.model.ChatHistory.Status;
import ma.emsi.atlasmaint.realtime.SseHub;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** La question est acceptée immédiatement (202), traitée en arrière-plan et rattachée à une conversation privée. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssistantFlowIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper json;

    @MockitoSpyBean
    private SseHub hub;

    @Test
    void askIsAsynchronousAndConversationsArePrivate() throws Exception {
        String tech = token("technicien");
        JsonNode accepted = json.readTree(mvc.perform(post("/api/assistant/ask").header("Authorization", tech)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"question\":\"Comment remplacer les filtres G4 ?\"}"))
                .andExpect(status().isAccepted())
                .andReturn().getResponse().getContentAsString());
        long messageId = accepted.get("id").asLong();
        long conversationId = accepted.get("conversationId").asLong();

        JsonNode message = null;
        for (int i = 0; i < 50; i++) {
            message = fetch(tech, "/api/assistant/messages/" + messageId);
            if ("DONE".equals(message.get("status").asString())) {
                break;
            }
            Thread.sleep(100);
        }
        assertThat(message.get("status").asString()).isEqualTo("DONE");
        assertThat(message.get("answer").get("unavailable").asBoolean()).isTrue();
        verify(hub, timeout(2000)).send(anyLong(), eq("assistant"), argThat(e -> e instanceof AssistantEvent a
                && a.type().equals("done") && a.messageId() == messageId && a.message().status() == Status.DONE));

        JsonNode conversations = fetch(tech, "/api/assistant/conversations");
        assertThat(conversations.toString()).contains("Comment remplacer les filtres G4");
        assertThat(fetch(tech, "/api/assistant/conversations/" + conversationId).get("messages").size()).isEqualTo(1);

        String other = token("responsable");
        mvc.perform(get("/api/assistant/conversations/" + conversationId).header("Authorization", other))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/assistant/messages/" + messageId).header("Authorization", other))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/assistant/conversations/" + conversationId).header("Authorization", other))
                .andExpect(status().isNotFound());

        mvc.perform(delete("/api/assistant/conversations/" + conversationId).header("Authorization", tech))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/assistant/conversations/" + conversationId).header("Authorization", tech))
                .andExpect(status().isNotFound());
    }

    @Test
    void blankQuestionIsRejected() throws Exception {
        mvc.perform(post("/api/assistant/ask").header("Authorization", token("technicien"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"question\":\"  \"}"))
                .andExpect(status().isBadRequest());
    }

    private JsonNode fetch(String token, String path) throws Exception {
        return json.readTree(mvc.perform(get(path)
                        .header("Authorization", token))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private String token(String who) throws Exception {
        String body = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + who + "@atlasmaint.local\",\"password\":\"AtlasMaint2026!\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(body).get("token").asString();
    }
}
