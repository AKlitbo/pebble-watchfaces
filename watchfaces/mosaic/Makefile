# host specs for the family's own C, run from this folder in WSL or any Linux with a C compiler
# `make spec` builds each spec as its own Unity program and runs it, and stops at the first one that fails

# Unity ships with the framework, so paf puts it in paf/
UNITY ?= paf/tools/c-spec/unity
CFLAGS = -std=c11 -Wall -Wextra -Werror
BUILD = targets/spec

# a few headers are included as mosaic/..., which the face build gets by staging core/c as mosaic
# a link to core/c named mosaic does the same here
MOSAIC = -I$(BUILD)/inc

# each spec's include folders and sources, as its header gives them
look_string = -Icore/c core/c/look_string.spec.c core/c/look_string.c
layout_places = -Ipaf/c/core -Icore/c core/c/layout_places.spec.c core/c/layout_places.c paf/c/core/layout/layout_string.c
wind_arrow = -Ipaf/c/core $(MOSAIC) core/c/draw/wind_arrow.spec.c core/c/draw/wind_arrow.c paf/c/core/weather/wind_dir.c
# round_rows reads the ring from the face's ring.h, so it runs once for each face
round_rows_gridlock = -Igridlock/src/c $(MOSAIC) core/c/engine/round_rows.spec.c core/c/engine/round_rows.c
round_rows_sidereel = -Isidereel/src/c $(MOSAIC) core/c/engine/round_rows.spec.c core/c/engine/round_rows.c

SPECS = look_string layout_places wind_arrow round_rows_gridlock round_rows_sidereel

.PHONY: spec unity $(SPECS)
.DEFAULT_GOAL := spec

spec: $(SPECS)

unity:
	@test -f $(UNITY)/unity.c || { echo "no Unity at $(UNITY). Run paf sync first"; exit 1; }
	@mkdir -p $(BUILD)/inc
	@ln -sfn $(CURDIR)/core/c $(BUILD)/inc/mosaic

$(SPECS): unity
	$(CC) $(CFLAGS) -I$(UNITY) $($@) $(UNITY)/unity.c -o $(BUILD)/$@
	./$(BUILD)/$@
