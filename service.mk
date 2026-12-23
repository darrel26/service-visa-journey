# Per-repo settings for the managed Makefile (see ../service-template/service.mk.example).
# Frontend-only service: no backend/ directory.
FRONTEND_SETUP = [ -d node_modules ] || bun install
FRONTEND_DEV   = bun run dev
FRONTEND_TEST  = bun test
FRONTEND_LINT  = bun run check
FRONTEND_BUILD = bun run build
FRONTEND_CLEAN = rm -rf build .svelte-kit
