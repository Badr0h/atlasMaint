package ma.emsi.atlasmaint.security;

/**
 * Expressions @PreAuthorize alignées sur la matrice des rôles du CDC (§4).
 */
public final class Roles {

    private Roles() {
    }

    /** Acteurs terrain : technicien, responsable, administrateur (pas la direction). */
    public static final String FIELD = "hasAnyRole('TECHNICIAN','MAINTENANCE_MANAGER','ADMIN')";
    public static final String MANAGE = "hasAnyRole('MAINTENANCE_MANAGER','ADMIN')";
    public static final String ADMIN = "hasRole('ADMIN')";
    /** Seul rôle autorisé à accorder une dérogation de redondance. */
    public static final String MANAGER_ONLY = "hasRole('MAINTENANCE_MANAGER')";
    public static final String DASHBOARD = "hasAnyRole('MAINTENANCE_MANAGER','ADMIN','DIRECTION')";
}
