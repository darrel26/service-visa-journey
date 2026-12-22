# Single migration lifecycle — implementation in scripts/migrate.sh.
# Sensitive values are read from .env / .env.local only (see .env.example);
# nothing secret is hard-coded here. Usage:
#   make migrate-new NAME=add_foo
#   make migrate-up    TARGET=local|remote     (default: local)
#   make migrate-down  TARGET=local|remote CONFIRM=1
#   make migrate-status TARGET=local|remote
#   make db-reset      (local only)
TARGET ?= local
export MIGRATE_TARGET := $(TARGET)

.PHONY: help migrate-new migrate-up migrate-down migrate-status db-reset

help: ## Show migration targets
	@grep -E '^[a-z-]+:.*##' $(MAKEFILE_LIST) | awk 'BEGIN{FS=":.*##"} {printf "  %-20s %s\n", $$1, $$2}'

migrate-new: ## Create migration: make migrate-new NAME=<description>
	@test -n "$(NAME)" || (echo "usage: make migrate-new NAME=<description>" && exit 1)
	./scripts/migrate.sh new $(NAME)

migrate-up: ## Apply pending migrations (TARGET=local|remote, default local)
	./scripts/migrate.sh up

migrate-down: ## Revert latest migration (destructive; requires CONFIRM=1)
	./scripts/migrate.sh down

migrate-status: ## List applied vs local migration versions (TARGET=local|remote)
	./scripts/migrate.sh status

db-reset: ## Local only: drop local DB and re-apply all migrations + seed
	./scripts/migrate.sh reset
