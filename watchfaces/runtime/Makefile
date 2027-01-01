# host specs for the face's own C, run from this folder in WSL or any Linux with a C compiler
# `make spec` builds each spec as its own Unity program and runs it, and stops at the first one that fails

# paf leaves the framework's tests out of paf/, so Unity comes from a framework checkout
# the default is the framework repo cloned beside this one, and CI passes the copy at the pinned tag
UNITY ?= ../../../pebble-app-framework/tests/c/spec/unity
CFLAGS = -std=c11 -Wall -Wextra -Werror
BUILD = targets/spec

# each spec's include folders and sources
look_code = -Ipaf/c/core -Isrc/c src/c/look/look_code.spec.c src/c/look/look_code.c \
	paf/c/core/role/setup_code.c paf/c/core/layout/layout_string.c

SPECS = look_code

.PHONY: spec unity $(SPECS)
.DEFAULT_GOAL := spec

spec: $(SPECS)

unity:
	@test -f $(UNITY)/unity.c || { echo "no Unity at $(UNITY). Pass UNITY=<framework>/tests/c/spec/unity"; exit 1; }
	@mkdir -p $(BUILD)

$(SPECS): unity
	$(CC) $(CFLAGS) -I$(UNITY) $($@) $(UNITY)/unity.c -o $(BUILD)/$@
	./$(BUILD)/$@
