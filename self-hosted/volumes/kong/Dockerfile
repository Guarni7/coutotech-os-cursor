# ==============================================================
# Coutotech-OS - Kong API Gateway (custom image)
# ==============================================================
# Pre-installs gettext-base (provides envsubst) at build time
# so there is NEVER a runtime dependency on apt-get.
# ==============================================================
FROM kong:3.5

USER root
RUN apt-get update -qq \
    && apt-get install -y -qq --no-install-recommends gettext-base curl \
    && rm -rf /var/lib/apt/lists/*
USER kong
