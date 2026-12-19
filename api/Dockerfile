FROM eclipse-temurin:25-jdk AS build

WORKDIR /build

COPY gradlew settings.gradle.kts build.gradle.kts lombok.config ./
COPY gradle/ gradle/
RUN ./gradlew --no-daemon dependencies > /dev/null

COPY src/ src/
RUN ./gradlew --no-daemon bootJar

FROM eclipse-temurin:25-jre

# Tesseract reads scanned invoices on this machine; distribution packages
# follow the base image, so their versions are not pinned.
# hadolint ignore=DL3008
RUN apt-get update && \
    apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-deu tesseract-ocr-eng && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=build /build/build/libs/api.jar api.jar
COPY docker-entrypoint.sh docker-entrypoint.sh

RUN chmod +x docker-entrypoint.sh && \
    useradd --uid 1000 --no-create-home --shell /usr/sbin/nologin clarity || true && \
    mkdir -p /app/data && \
    chown -R 1000:1000 /app

USER 1000

EXPOSE 8080

# The image has neither curl nor wget, so bash asks the public setup status
# itself. Spring only opens the port once the whole context is up.
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/8080 && printf 'GET /v1/setup/status/ HTTP/1.0\\r\\n\\r\\n' >&3 && head -n1 <&3 | grep -q ' 200'"]

ENTRYPOINT ["/app/docker-entrypoint.sh"]