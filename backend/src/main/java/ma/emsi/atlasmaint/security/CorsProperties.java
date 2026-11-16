package ma.emsi.atlasmaint.security;

import java.util.Arrays;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "atlasmaint.cors")
public class CorsProperties {

    /**
     * Comma-separated origins, e.g. http://localhost:3000,http://localhost:5173
     */
    private String allowedOrigins = "http://localhost:3000,http://localhost:5173";

    public List<String> getAllowedOrigins() {
        return Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
    }

    public void setAllowedOrigins(String allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }
}
