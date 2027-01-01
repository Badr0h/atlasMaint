FROM maven:3.9-eclipse-temurin-21-alpine AS build
WORKDIR /app
COPY pom.xml .
# Dependances dans leur propre couche, reutilisee tant que pom.xml ne change pas, avec nouvel
# essai : Maven Central refuse parfois les telechargements des machines de CI (erreur 429).
RUN for i in 1 2 3; do mvn -q -B dependency:go-offline && exit 0; sleep 45; done; exit 1
COPY src ./src
RUN mvn -q -B -DskipTests package

FROM eclipse-temurin:21-jre-alpine
RUN addgroup -S atlas \
    && adduser -S -G atlas -H -D atlas
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
RUN chown atlas:atlas /app/app.jar
USER atlas
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=8 \
  CMD wget -qO- http://127.0.0.1:8080/api/health || exit 1
ENTRYPOINT ["java", "-jar", "app.jar"]
