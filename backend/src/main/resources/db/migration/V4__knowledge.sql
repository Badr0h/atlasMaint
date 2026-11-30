-- Module B : RAG local (documents, segments vectorisés, historique, évaluations)

CREATE TABLE documents (
    id                  BIGSERIAL PRIMARY KEY,
    title               VARCHAR(255) NOT NULL,
    doc_type            VARCHAR(32)  NOT NULL,
    file_name           VARCHAR(255) NOT NULL,
    equipment_model_id  BIGINT REFERENCES equipment_models(id),
    source              VARCHAR(16)  NOT NULL,
    work_order_id       BIGINT REFERENCES work_orders(id),
    sha256              VARCHAR(64)  NOT NULL UNIQUE,
    page_count          INT          NOT NULL DEFAULT 0,
    chunk_count         INT          NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE document_chunks (
    id           BIGSERIAL PRIMARY KEY,
    document_id  BIGINT       NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_index  INT          NOT NULL,
    page         INT,
    section      VARCHAR(255),
    content      TEXT         NOT NULL,
    embedding    vector(1024) NOT NULL,
    content_tsv  tsvector GENERATED ALWAYS AS (to_tsvector('french', content)) STORED
);
CREATE INDEX idx_chunks_document ON document_chunks(document_id);
CREATE INDEX idx_chunks_embedding ON document_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_chunks_tsv ON document_chunks USING gin (content_tsv);

CREATE TABLE chat_history (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT REFERENCES users(id),
    equipment_id   BIGINT REFERENCES equipments(id),
    work_order_id  BIGINT REFERENCES work_orders(id),
    question       TEXT         NOT NULL,
    answer         TEXT         NOT NULL,
    refused        BOOLEAN      NOT NULL,
    sources        TEXT,
    confidence     NUMERIC(5,1),
    latency_ms     BIGINT,
    feedback       VARCHAR(8),
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE rag_evaluations (
    id                  BIGSERIAL PRIMARY KEY,
    run_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    total               INT           NOT NULL,
    answerable          INT           NOT NULL,
    answered_correctly  INT           NOT NULL,
    unanswerable        INT           NOT NULL,
    refused_correctly   INT           NOT NULL,
    false_refusals      INT           NOT NULL,
    answer_accuracy     NUMERIC(5,1)  NOT NULL,
    refusal_accuracy    NUMERIC(5,1)  NOT NULL,
    avg_latency_ms      BIGINT        NOT NULL,
    details             TEXT          NOT NULL
);
