# Bean Dash — root Makefile
#
# make package builds dist/BeanDash/ so it matches the live site, then writes
# dist/BeanDash.tar.gz. That tarball is the release artifact. Each directory
# in DIRS copies the files it contributes; this Makefile copies the files that
# live here (index.html, styles.css).

APP       := BeanDash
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
REMOTE   := ~/public_html/arcade/beandash

LOCAL_RELEASE_DIR := /Library/WebServer/Documents/arcade/beandash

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

release: localrelease

localrelease: package
	rm -rf $(LOCAL_RELEASE_DIR)
	mkdir -p $(dir $(LOCAL_RELEASE_DIR))
	cp -R $(DIST) $(LOCAL_RELEASE_DIR)
	@echo "*** $(THISDIR): completed release — $(LOCAL_RELEASE_DIR) ***"
	@echo "*** $(THISDIR): live at http://localhost/arcade/beandash/ ***"

relsman: package
	ssh -i $(SSH_KEY) -p $(SSH_PORT) $(SSH_HOST) 'mkdir -p ~/public_html/arcade'
	rsync -az --delete -e "ssh -i $(SSH_KEY) -p $(SSH_PORT)" $(DIST)/ $(SSH_HOST):$(REMOTE).new/
	ssh -i $(SSH_KEY) -p $(SSH_PORT) $(SSH_HOST) 'set -e; rm -rf $(REMOTE).bak; if [ -d $(REMOTE) ]; then mv $(REMOTE) $(REMOTE).bak; fi; if mv $(REMOTE).new $(REMOTE); then rm -rf $(REMOTE).bak; else if [ -d $(REMOTE).bak ]; then mv $(REMOTE).bak $(REMOTE); fi; exit 1; fi'
	@echo "*** $(THISDIR): completed relsman — https://stevemansour.com/arcade/beandash/ ***"

# Dev preview of the source tree. The production tree is what `make release` installs.
serve:
	@echo "Serving Bean Dash at http://localhost:$(PORT)"
	python3 -m http.server $(PORT)

help:
	@echo ""
	@echo "  make           — test, then package dist/BeanDash/ and dist/BeanDash.tar.gz"
	@echo "  make test      — run each directory's tests (src syntax-checks its modules)"
	@echo "  make package   — assemble dist/BeanDash/ and tar it to dist/BeanDash.tar.gz"
	@echo "  make clean     — remove dist/"
	@echo "  make release   — install dist/BeanDash into $(LOCAL_RELEASE_DIR)"
	@echo "  make relsman   — install dist/BeanDash on $(SSH_HOST):~/public_html/arcade/beandash"
	@echo "  make serve     — preview the source tree at http://localhost:$(PORT)"
	@echo ""
