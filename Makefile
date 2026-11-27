# Bean Bash — root Makefile
#
# make package builds dist/beanbash/ so it matches the live site, then writes
# dist/beanbash.tar.gz. That tarball is the release artifact. Each directory
# in DIRS copies the files it contributes; this Makefile copies the files that
# live here (index.html, styles.css).

APP       := beanbash
REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST))))
DIST_ROOT := $(REPO_ROOT)/dist
DIST      := $(DIST_ROOT)/$(APP)
DIRS      := src
THISDIR   := $(APP)
PORT      ?= 8000

# Remote server deployment (same host and key as gcu / tempest / rubiks)
SSH_KEY  := ~/.ssh/id_sman
SSH_PORT := 1291
SSH_HOST := sman@stevemansour.com
REMOTE   := ~/arcade/beanbash

LOCAL_RELEASE_DIR := /Library/WebServer/Documents/arcade/beanbash

.PHONY: all test clean package release relsman serve help

all: test package

test:
	@set -e; \
	for dir in $(DIRS); do \
		(cd $$dir && $(MAKE) test); \
	done
	@echo "*** $(THISDIR): completed test ***"

clean:
	rm -rf $(DIST_ROOT)
	@set -e; \
	for dir in $(DIRS); do \
		(cd $$dir && $(MAKE) clean); \
	done
	@echo "*** $(THISDIR): completed clean ***"

package:
	@echo "Distribution directory = $(DIST)"
	rm -rf $(DIST)
	mkdir -p $(DIST)
	cp index.html styles.css $(DIST)/
	@set -e; \
	for dir in $(DIRS); do \
		(cd $$dir && $(MAKE) package); \
	done
	rm -f $(DIST_ROOT)/$(APP).tar.gz
	tar -C $(DIST_ROOT) -czf $(DIST_ROOT)/$(APP).tar.gz $(APP)
	@echo "*** $(THISDIR): completed package — dist/$(APP).tar.gz ready ***"

release: package
	rm -rf $(LOCAL_RELEASE_DIR)
	mkdir -p $(dir $(LOCAL_RELEASE_DIR))
	cp -R $(DIST) $(LOCAL_RELEASE_DIR)
	@echo "*** $(THISDIR): completed release — $(LOCAL_RELEASE_DIR) ***"
	@echo "*** $(THISDIR): live at http://localhost/arcade/$(APP)/ ***"

relsman: package
	ssh -i $(SSH_KEY) -p $(SSH_PORT) $(SSH_HOST) 'mkdir -p ~/arcade'
	rsync -az --delete -e "ssh -i $(SSH_KEY) -p $(SSH_PORT)" $(DIST)/ $(SSH_HOST):$(REMOTE).new/
	ssh -i $(SSH_KEY) -p $(SSH_PORT) $(SSH_HOST) 'rm -rf $(REMOTE).bak && if [ -d $(REMOTE) ]; then mv $(REMOTE) $(REMOTE).bak; fi && mv $(REMOTE).new $(REMOTE) && rm -rf $(REMOTE).bak'
	@echo "*** $(THISDIR): completed relsman — $(SSH_HOST):~/arcade/$(APP) ***"

# Dev preview of the source tree. The production tree is what `make release` installs.
serve:
	@echo "Serving Bean Bash at http://localhost:$(PORT)"
	python3 -m http.server $(PORT)

help:
	@echo ""
	@echo "  make           — test, then package dist/beanbash/ and dist/beanbash.tar.gz"
	@echo "  make test      — run each directory's tests (src syntax-checks its modules)"
	@echo "  make package   — assemble dist/beanbash/ and tar it to dist/beanbash.tar.gz"
	@echo "  make clean     — remove dist/"
	@echo "  make release   — install dist/beanbash into $(LOCAL_RELEASE_DIR)"
	@echo "  make relsman   — install dist/beanbash on $(SSH_HOST):~/arcade/beanbash"
	@echo "  make serve     — preview the source tree at http://localhost:$(PORT)"
	@echo ""
