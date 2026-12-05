package ma.emsi.atlasmaint.knowledge;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "atlasmaint.knowledge")
public class KnowledgeProperties {

    private boolean enabled = true;
    private String ollamaBaseUrl = "http://localhost:11434";
    private String chatModel = "qwen2.5:7b";
    private String embeddingModel = "bge-m3";
    /** Similarité cosinus minimale pour considérer qu'un extrait fonde une réponse (CDC FB4). */
    private double similarityThreshold = 0.55;
    private int topK = 5;
    private String corpusPath = "/corpus/atlasdc";
    private String evaluationFile = "/corpus/eval/questions.json";
    private boolean autoIngest = true;
    private int timeoutSeconds = 180;
    /** bge-m3 renvoie des NaN en FP16 sur GPU Turing (RTX 20xx) : 0 force l'embedding sur CPU, null = choix d'Ollama. */
    private Integer embeddingNumGpu = 0;
    /** Durée de maintien des modèles en mémoire Ollama entre deux requêtes (évite le rechargement de ~70 s). */
    private String keepAlive = "30m";
    private boolean cacheEnabled = true;
    /** Cosinus minimal entre deux questions pour réutiliser une réponse (volontairement strict). */
    private double cacheSimilarity = 0.96;
    /** Nombre maximal d'extraits d'un même document dans le contexte (diversité des sources). */
    private int maxChunksPerDocument = 3;
    /** Plafond de tokens générés : au-delà, le modèle tourne pour rien sur CPU. */
    private int numPredict = 600;
    /** Fenêtre de contexte. 4096 suffit aux extraits et va plus vite que 8192 sur CPU. */
    private int numCtx = 4096;

    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public String getOllamaBaseUrl() { return ollamaBaseUrl; }
    public void setOllamaBaseUrl(String ollamaBaseUrl) { this.ollamaBaseUrl = ollamaBaseUrl; }
    public String getChatModel() { return chatModel; }
    public void setChatModel(String chatModel) { this.chatModel = chatModel; }
    public String getEmbeddingModel() { return embeddingModel; }
    public void setEmbeddingModel(String embeddingModel) { this.embeddingModel = embeddingModel; }
    public double getSimilarityThreshold() { return similarityThreshold; }
    public void setSimilarityThreshold(double similarityThreshold) { this.similarityThreshold = similarityThreshold; }
    public int getTopK() { return topK; }
    public void setTopK(int topK) { this.topK = topK; }
    public String getCorpusPath() { return corpusPath; }
    public void setCorpusPath(String corpusPath) { this.corpusPath = corpusPath; }
    public String getEvaluationFile() { return evaluationFile; }
    public void setEvaluationFile(String evaluationFile) { this.evaluationFile = evaluationFile; }
    public boolean isAutoIngest() { return autoIngest; }
    public void setAutoIngest(boolean autoIngest) { this.autoIngest = autoIngest; }
    public int getTimeoutSeconds() { return timeoutSeconds; }
    public void setTimeoutSeconds(int timeoutSeconds) { this.timeoutSeconds = timeoutSeconds; }
    public Integer getEmbeddingNumGpu() { return embeddingNumGpu; }
    public void setEmbeddingNumGpu(Integer embeddingNumGpu) { this.embeddingNumGpu = embeddingNumGpu; }
    public String getKeepAlive() { return keepAlive; }
    public void setKeepAlive(String keepAlive) { this.keepAlive = keepAlive; }
    public boolean isCacheEnabled() { return cacheEnabled; }
    public void setCacheEnabled(boolean cacheEnabled) { this.cacheEnabled = cacheEnabled; }
    public double getCacheSimilarity() { return cacheSimilarity; }
    public void setCacheSimilarity(double cacheSimilarity) { this.cacheSimilarity = cacheSimilarity; }
    public int getMaxChunksPerDocument() { return maxChunksPerDocument; }
    public void setMaxChunksPerDocument(int maxChunksPerDocument) { this.maxChunksPerDocument = maxChunksPerDocument; }
    public int getNumPredict() { return numPredict; }
    public void setNumPredict(int numPredict) { this.numPredict = numPredict; }
    public int getNumCtx() { return numCtx; }
    public void setNumCtx(int numCtx) { this.numCtx = numCtx; }
}
