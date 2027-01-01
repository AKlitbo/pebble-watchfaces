# host specs for the face's own C, run from this folder in WSL or any Linux with a C compiler
# `make spec` builds each spec as its own Unity program and runs it, and stops at the first one that fails

# Unity ships with the framework, so paf puts it in paf/
UNITY ?= paf/tools/c-spec/unity
CFLAGS = -std=c11 -Wall -Wextra -Werror
BUILD = targets/spec

# each spec's include folders and sources
spots = -Ipaf/c/core -Ipaf/c/pebble -Isrc/c src/c/stats/spots.spec.c src/c/stats/spots.c \
	paf/c/core/wire/readings_panels.c paf/c/core/text/cstring_fit.c paf/c/core/text/text_case.c \
	paf/c/core/units/wind.c paf/c/core/clock/duration.c paf/c/core/clock/clock_format.c \
	paf/c/core/weather/weather_text.c paf/c/core/weather/wx_label.c
quick_view = -Isrc/c src/c/layout/quick_view.spec.c src/c/layout/quick_view.c
look_code = -Ipaf/c/core -Isrc/c src/c/look/look_code.spec.c src/c/look/look_code.c \
	paf/c/core/role/setup_code.c paf/c/core/layout/layout_string.c

SPECS = spots quick_view look_code

.PHONY: spec unity $(SPECS)
.DEFAULT_GOAL := spec

spec: $(SPECS)

unity:
	@test -f $(UNITY)/unity.c || { echo "no Unity at $(UNITY). Run paf sync first"; exit 1; }
	@mkdir -p $(BUILD)

$(SPECS): unity
	$(CC) $(CFLAGS) -I$(UNITY) $($@) $(UNITY)/unity.c -o $(BUILD)/$@
	./$(BUILD)/$@
