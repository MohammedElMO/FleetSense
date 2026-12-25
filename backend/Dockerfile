FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app
COPY pom.xml .
RUN --mount=type=cache,target=/root/.m2 mvn -B -q test-compile
COPY src src
RUN --mount=type=cache,target=/root/.m2 mvn -B -q package

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=build /app/target/fleetsense.jar app.jar
RUN mkdir -p /app/keys && chown 10001:10001 /app/keys && chmod 700 /app/keys
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
