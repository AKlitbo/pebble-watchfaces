/**
 * @file contract.h
 * @brief What the shared panel bodies draw into. Every one of them includes this name, so each face has one.
 *
 * @ingroup watchface-sidereel
 */
#pragma once
#include <pebble.h>

#include "contract/fonts.h"   // the face's size-named font slots (FONT_TEKO_26, ...) for every module
#include "panel-kit/engine/panel_engine.h"
#include "ui/engine/engine.h"  // the shared slot engine this sits on (EngineSlot/EngineBuild)
