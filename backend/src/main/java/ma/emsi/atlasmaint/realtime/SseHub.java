package ma.emsi.atlasmaint.realtime;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * Flux Server-Sent Events par utilisateur (plusieurs onglets possibles).
 * Événements : {@code notification}, {@code assistant}, {@code ping}.
 */
@Component
public class SseHub {

    private static final Logger log = LoggerFactory.getLogger(SseHub.class);
    private static final long TIMEOUT_MS = Duration.ofMinutes(30).toMillis();

    private final Map<Long, List<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter register(Long userId) {
        SseEmitter emitter = new SseEmitter(TIMEOUT_MS);
        List<SseEmitter> list = emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>());
        list.add(emitter);
        Runnable remove = () -> list.remove(emitter);
        emitter.onCompletion(remove);
        emitter.onTimeout(() -> {
            remove.run();
            emitter.complete();
        });
        emitter.onError(e -> remove.run());
        send(emitter, list, "ping", Map.of("connected", true));
        return emitter;
    }

    public void send(Long userId, String event, Object data) {
        List<SseEmitter> list = emitters.get(userId);
        if (list == null) {
            return;
        }
        for (SseEmitter emitter : list) {
            send(emitter, list, event, data);
        }
    }

    public int connectionCount() {
        return emitters.values().stream().mapToInt(List::size).sum();
    }

    /** Les proxys ferment les connexions inactives : un ping régulier les garde ouvertes et purge les clients partis. */
    @Scheduled(fixedRate = 20_000)
    public void heartbeat() {
        emitters.forEach((userId, list) -> list.forEach(e -> send(e, list, "ping", Map.of())));
    }

    private static void send(SseEmitter emitter, List<SseEmitter> list, String event, Object data) {
        try {
            emitter.send(SseEmitter.event().name(event).data(data));
        } catch (IOException | IllegalStateException ex) {
            log.debug("Client SSE déconnecté : {}", ex.getMessage());
            list.remove(emitter);
        }
    }
}
