package ma.emsi.atlasmaint.knowledge.domain.model;

/** Texte extrait d'une page (page = null pour les formats sans pagination, ex. DOCX). */
public record PageText(Integer page, String text) {
}
