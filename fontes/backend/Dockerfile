FROM maven:3.10.0-eclipse-temurin-27 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 \
    mvn -B -ntp -DskipTests clean package

FROM eclipse-temurin:25-jre-alpine

WORKDIR /app

RUN apk upgrade --no-cache \
    && addgroup -S app && adduser -S app -G app

COPY --from=build --chown=app:app \
    /app/target/*.jar app.jar

USER app

ENV SPRING_PROFILES_ACTIVE=api

EXPOSE 8082

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
