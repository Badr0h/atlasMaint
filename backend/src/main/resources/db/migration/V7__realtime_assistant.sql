-- Notifications : une ligne par destinataire (lu / non lu individuel) et lien vers l'objet concerné
ALTER TABLE notifications ADD COLUMN link VARCHAR(255);

INSERT INTO notifications (user_id, role_code, kind, message, read_flag, created_at)
SELECT ur.user_id, n.role_code, n.kind, n.message, n.read_flag, n.created_at
FROM notifications n
JOIN roles r ON r.code = n.role_code
JOIN user_roles ur ON ur.role_id = r.id
JOIN users u ON u.id = ur.user_id AND u.active
WHERE n.user_id IS NULL;

DELETE FROM notifications WHERE user_id IS NULL;
ALTER TABLE notifications ALTER COLUMN user_id SET NOT NULL;
CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);

-- Assistant : conversations, traitement asynchrone, réponse complète rejouable
CREATE TABLE conversations (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title         VARCHAR(160) NOT NULL,
    equipment_id  BIGINT REFERENCES equipments(id),
    work_order_id BIGINT REFERENCES work_orders(id),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_conversations_user ON conversations(user_id, updated_at DESC);

ALTER TABLE chat_history
    ADD COLUMN conversation_id BIGINT REFERENCES conversations(id) ON DELETE CASCADE,
    ADD COLUMN status          VARCHAR(16) NOT NULL DEFAULT 'DONE',
    ADD COLUMN payload         TEXT,
    ADD COLUMN from_cache      BOOLEAN     NOT NULL DEFAULT FALSE;
CREATE INDEX idx_chat_history_conversation ON chat_history(conversation_id, created_at);
CREATE INDEX idx_chat_history_status ON chat_history(status) WHERE status IN ('PENDING', 'RUNNING');

-- Cache de réponses : exact (question normalisée) puis sémantique (cosinus), invalidé par version du corpus
CREATE TABLE rag_answer_cache (
    id              BIGSERIAL PRIMARY KEY,
    question_norm   TEXT         NOT NULL,
    embedding       vector(1024) NOT NULL,
    equipment_id    BIGINT,
    corpus_version  VARCHAR(64)  NOT NULL,
    payload         TEXT         NOT NULL,
    hits            INT          NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cache_lookup ON rag_answer_cache(corpus_version, question_norm);
CREATE INDEX idx_cache_embedding ON rag_answer_cache USING hnsw (embedding vector_cosine_ops);

-- Plein texte insensible aux accents (« temperature » trouve « température »)
CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE TEXT SEARCH CONFIGURATION fr_unaccent (COPY = french);
ALTER TEXT SEARCH CONFIGURATION fr_unaccent
    ALTER MAPPING FOR hword, hword_part, word WITH unaccent, french_stem;

DROP INDEX idx_chunks_tsv;
ALTER TABLE document_chunks DROP COLUMN content_tsv;
ALTER TABLE document_chunks
    ADD COLUMN content_tsv tsvector GENERATED ALWAYS AS (to_tsvector('fr_unaccent'::regconfig, content)) STORED;
CREATE INDEX idx_chunks_tsv ON document_chunks USING gin (content_tsv);
