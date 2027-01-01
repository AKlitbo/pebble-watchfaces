# host specs for the lib's own C, run from this folder in WSL or any Linux with a C compiler
# `make spec` builds each spec as its own Unity program and runs it, and stops at the first one that fails

# Unity ships with the framework, so paf puts it in paf/
UNITY ?= paf/tools/c-spec/unity
CFLAGS = -std=c11 -Wall -Wextra -Werror
BUILD = targets/spec

# a few headers are included as panel-kit/..., which the face build gets by staging src/c as panel-kit
# a link to src/c named panel-kit does the same here
PANEL_KIT = -I$(BUILD)/inc

# the faces sit outside the lib, beside it under watchfaces/
FACES = ../../watchfaces

# each spec's include folders and sources, as its header gives them
look_string = -Isrc/c src/c/look/look_string.spec.c src/c/look/look_string.c
layout_places = -Ipaf/c/core -Isrc/c src/c/layout/layout_places.spec.c src/c/layout/layout_places.c paf/c/core/layout/layout_string.c
wind_arrow = -Ipaf/c/core $(PANEL_KIT) src/c/draw/wind_arrow.spec.c src/c/draw/wind_arrow.c paf/c/core/weather/wind_dir.c
# round_rows reads the ring from the face's ring.h, so it runs once for each face
round_rows_gridlock = -I$(FACES)/gridlock/src/c $(PANEL_KIT) src/c/engine/round_rows.spec.c src/c/engine/round_rows.c
round_rows_sidereel = -I$(FACES)/sidereel/src/c $(PANEL_KIT) src/c/engine/round_rows.spec.c src/c/engine/round_rows.c

SPECS = look_string layout_places wind_arrow round_rows_gridlock round_rows_sidereel

.PHONY: spec unity $(SPECS)
.DEFAULT_GOAL := spec

spec: $(SPECS)

unity:
	@test -f $(UNITY)/unity.c || { echo "no Unity at $(UNITY). Run paf sync first"; exit 1; }
	@mkdir -p $(BUILD)/inc
	@ln -sfn $(CURDIR)/src/c $(BUILD)/inc/panel-kit

$(SPECS): unity
	$(CC) $(CFLAGS) -I$(UNITY) $($@) $(UNITY)/unity.c -o $(BUILD)/$@
	./$(BUILD)/$@
