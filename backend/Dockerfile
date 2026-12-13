# Multi-stage production Dockerfile for portfolio-backend (Rust Axum)
FROM rust:1-slim-bookworm AS builder

WORKDIR /app

# Cache Cargo dependencies before copying application source
COPY Cargo.toml Cargo.lock ./
RUN mkdir -p src \
    && printf 'fn main() {}\n' > src/main.rs \
    && cargo build --release --locked \
    && rm -rf src

# Build the real backend binary
COPY src ./src
RUN touch src/main.rs && cargo build --release --locked

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --system --uid 10001 --create-home --shell /usr/sbin/nologin appuser

COPY --from=builder /app/target/release/portfolio-backend /usr/local/bin/portfolio-backend

USER appuser

ENV HOST=0.0.0.0
ENV PORT=8080

EXPOSE 8080

CMD ["/usr/local/bin/portfolio-backend"]
