# src/ — Bean Dash modules.
# This directory contributes src/*.js to dist/BeanDash/src/.

REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))/..)
DIST      := $(REPO_ROOT)/dist/BeanDash
THISDIR   := src

.PHONY: all clean package test

all: test
	@echo "*** $(THISDIR): completed build ***"

clean:
	@echo "*** $(THISDIR): completed clean ***"

package:
	mkdir -p $(DIST)/src
	cp *.js $(DIST)/src/
	@echo "*** $(THISDIR): completed package ***"

test:
	@set -e; \
	for f in *.js; do \
		node --check "$$f"; \
	done
	@echo "*** $(THISDIR): completed test ***"
