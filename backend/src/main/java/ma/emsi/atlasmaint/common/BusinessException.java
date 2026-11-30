package ma.emsi.atlasmaint.common;

import java.util.Map;

/**
 * Règle métier violée : renvoyée en HTTP 409 avec un code stable exploitable par le front.
 */
public class BusinessException extends RuntimeException {

    private final String code;
    private final Map<String, Object> details;

    public BusinessException(String code, String message) {
        this(code, message, Map.of());
    }

    public BusinessException(String code, String message, Map<String, Object> details) {
        super(message);
        this.code = code;
        this.details = details;
    }

    public String getCode() {
        return code;
    }

    public Map<String, Object> getDetails() {
        return details;
    }
}
