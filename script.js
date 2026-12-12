(function () {
  "use strict";

  // The projector artwork provides the rims, fixed axles and casing. Each reel
  // has its own tilted plane. Only the five openings turn under the studio light.
  const makeReelRenderer = (canvas) => {
    const scene = canvas.getContext("2d");
    if (!scene?.createConicGradient || !window.Path2D || !window.DOMMatrix) return null;

    const face = document.createElement("canvas");
    face.width = face.height = 432;
    const ctx = face.getContext("2d");
    ctx.translate(216, 216);
    const aperture = new Path2D(
      "M -40 -189 Q 0 -198 40 -189 C 66 -183 74 -163 62 -139 " +
      "L 23 -79 Q 0 -47 -23 -79 L -62 -139 C -74 -163 -66 -183 -40 -189 Z"
    );
    const holes = new Path2D();
    for (let i = 0; i < 5; i++) holes.addPath(aperture, new DOMMatrix().rotate(i * 72));

    // Bake the brushed aluminium and wound film once, at the source resolution.
    const material = (colors, spacing, contrast) => {
      const surface = face.cloneNode();
      const brush = surface.getContext("2d");
      const light = brush.createConicGradient(-Math.PI / 2, 216, 216);
      colors.forEach((color, i) => light.addColorStop(i / (colors.length - 1), color));
      brush.fillStyle = light;
      brush.fillRect(0, 0, 432, 432);
      for (let r = 40; r < 216; r += spacing) {
        const grain = Math.sin(r * r * 9.3);
        brush.globalAlpha = contrast * grain * grain;
        brush.strokeStyle = grain < .6 ? "#160e08" : "#f4dcc1";
        brush.beginPath();
        brush.arc(216, 216, r, 0, 2 * Math.PI);
        brush.stroke();
      }
      return surface;
    };
    const metal = material(["#dbd2cb", "#c5bbb2", "#b6aaa0", "#bdb2a9", "#d4cac1", "#efe8e1",
      "#c9c0b9", "#b1a59b", "#ada197", "#c4bab2", "#c7bbb0", "#f7f2ef", "#dbd2cb"], .85, .045);
    const film = material(["#39281d", "#25190f", "#302115", "#22160e", "#37271c", "#39281d"], 1.5, .15);
    const edge = ctx.createRadialGradient(16, 0, 0, 0, 0, 216);
    edge.addColorStop(.195, "transparent");
    edge.addColorStop(.25, "black");
    edge.addColorStop(.93, "black");
    edge.addColorStop(1, "transparent");

    const reel = (x, y, rx, ry, tilt, angle) => {
      ctx.save();
      ctx.drawImage(metal, -216, -216);
      ctx.save();
      ctx.translate(1, 2);
      ctx.rotate(angle);
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = "#fff7eb";
      ctx.stroke(holes);
      ctx.restore();
      ctx.save();
      ctx.rotate(angle);
      ctx.clip(holes);
      ctx.rotate(-angle);
      ctx.drawImage(film, -216, -216);
      ctx.translate(-3, 4);
      ctx.rotate(angle);
      ctx.lineWidth = 17;
      ctx.strokeStyle = "#13090440";
      ctx.stroke(holes);
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#0009";
      ctx.stroke(holes);
      ctx.restore();
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = edge;
      ctx.fillRect(-216, -216, 432, 432);
      ctx.restore();
      scene.setTransform(rx / 216, 0, tilt / 216, ry / 216, x, y);
      scene.drawImage(face, -216, -216);
    };
    return (travel) => {
      scene.resetTransform();
      scene.clearRect(0, 0, canvas.width, canvas.height);
      // Same linear feed, different winding radii. Coordinates match the 1536px still.
      reel(701, 227, 177, 216, 4, .105 - travel / 187);
      reel(1156, 334, 142, 193, 5, .105 - travel / 165);
    };
  };

  const setupProjector = (canvas, reducedMotion) => {
    const trigger = canvas.closest("a");
    let render, frame, lastTime;
    let travel = 0;
    let speed = 0;
    let visible = true;
    let hovered = false;
    let powered = false;

    const tick = (time) => {
      const dt = Math.max(0, Math.min((time - lastTime) / 1000, .05));
      lastTime = time;
      // A quick motor start and a longer coast, independent of display refresh rate.
      const target = powered ? 135 : 0;
      speed += (target - speed) * (1 - Math.exp(-dt / (powered ? .12 : .24)));
      travel += speed * dt;
      render(travel);
      frame = powered || speed > 1 ? requestAnimationFrame(tick) : null;
    };
    const sync = () => {
      powered = hovered || trigger.matches(":focus-visible");
      if (!visible || document.hidden || reducedMotion.matches || document.querySelector("dialog[open]")) {
        cancelAnimationFrame(frame);
        frame = null;
        speed = 0;
      } else if (powered && !frame) {
        render ??= makeReelRenderer(canvas);
        if (!render) return;
        canvas.classList.add("is-ready");
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };
    trigger.addEventListener("pointerenter", (event) => {
      hovered = event.pointerType !== "touch";
      sync();
    });
    trigger.addEventListener("pointerleave", () => { hovered = false; sync(); });
    trigger.addEventListener("focus", sync);
    trigger.addEventListener("blur", sync);
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener?.("change", sync);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        sync();
      }).observe(trigger);
    }
  };

  const initializeEnhancements = () => {
    document.documentElement.classList.add("js");

    const header = document.querySelector("[data-header]");
    const menuButton = document.querySelector("[data-menu-toggle]");
    const navigation = document.querySelector("[data-nav]");
    const navigationPanel = navigation?.querySelector("[data-nav-panel]");
    const brandLink = header?.querySelector(".brand");
    const allNavLinks = Array.from(document.querySelectorAll("[data-nav-link]"));
    const hashNavLinks = allNavLinks.filter((link) => link.getAttribute("href")?.startsWith("#"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const reels = document.querySelector(".hero-art .reels");
    if (reels) setupProjector(reels, reducedMotion);
    const menuBackground = Array.from(
      document.querySelectorAll("body > .skip-link, main, body > .page-finale, body > footer, .header-resume"),
    );

    const isMenuOpen = () => menuButton?.getAttribute("aria-expanded") === "true";

    const setMenuOpen = (nextOpen) => {
      if (!menuButton || !navigation) return;
      menuButton.setAttribute("aria-expanded", String(nextOpen));
      menuButton.setAttribute("aria-label", nextOpen ? "Close navigation" : "Open navigation");
      navigation.classList.toggle("is-open", nextOpen);
      document.documentElement.classList.toggle("menu-open", nextOpen);
      document.body.classList.toggle("menu-open", nextOpen);
      menuBackground.forEach((element) => element.toggleAttribute("inert", nextOpen));
    };

    const closeMenu = ({ restoreFocus = false } = {}) => {
      setMenuOpen(false);
      if (restoreFocus) window.requestAnimationFrame(() => menuButton?.focus({ preventScroll: true }));
    };

    const focusSection = (link) => {
      if (!link.hash || !link.getAttribute("href").startsWith("#")) return;
      const target = document.getElementById(link.hash.slice(1));
      if (!target) return;

      window.requestAnimationFrame(() => {
        const hadTabIndex = target.hasAttribute("tabindex");
        if (!hadTabIndex) target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });

        if (!hadTabIndex) {
          target.addEventListener("blur", () => target.removeAttribute("tabindex"), {
            once: true,
          });
        }
      });
    };

    if (menuButton && navigation) {
      menuButton.addEventListener("click", () => {
        const nextOpen = !isMenuOpen();
        setMenuOpen(nextOpen);

        if (nextOpen) {
          window.requestAnimationFrame(() => {
            if (isMenuOpen()) navigation.querySelector("a[href]")?.focus({ preventScroll: true });
          });
        }
      });

      navigation.querySelectorAll("a[href]").forEach((link) => {
        link.addEventListener("click", () => {
          closeMenu();
          if (link.matches("[data-nav-link]")) {
            focusSection(link);
          } else if (
            link.target === "_blank" ||
            link.hasAttribute("download") ||
            link.getAttribute("href")?.startsWith("mailto:")
          ) {
            window.requestAnimationFrame(() => menuButton.focus({ preventScroll: true }));
          }
        });
      });

      brandLink?.addEventListener("click", closeMenu);

      const inlineNav = window.matchMedia("(min-width: 901px)");
      const syncNavMode = () => {
        document.documentElement.classList.remove("js-ready");
        if (inlineNav.matches && isMenuOpen()) closeMenu();
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            document.documentElement.classList.add("js-ready");
          });
        });
      };
      if (inlineNav.addEventListener) {
        inlineNav.addEventListener("change", syncNavMode);
      } else {
        inlineNav.addListener(syncNavMode);
      }

      navigation.addEventListener("click", (event) => {
        if (event.target !== navigation || !navigationPanel) return;
        closeMenu({ restoreFocus: true });
      });

      document.addEventListener("keydown", (event) => {
        if (!isMenuOpen()) return;

        if (event.key === "Escape") {
          event.preventDefault();
          closeMenu({ restoreFocus: true });
          return;
        }

        if (event.key !== "Tab") return;

        const focusableItems = [
          brandLink,
          menuButton,
          ...navigation.querySelectorAll(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ].filter(Boolean);
        const firstItem = focusableItems[0];
        const lastItem = focusableItems[focusableItems.length - 1];

        if (event.shiftKey && document.activeElement === firstItem) {
          event.preventDefault();
          lastItem.focus({ preventScroll: true });
        } else if (!event.shiftKey && document.activeElement === lastItem) {
          event.preventDefault();
          firstItem.focus({ preventScroll: true });
        } else if (!focusableItems.includes(document.activeElement)) {
          event.preventDefault();
          navigation.querySelector("a[href]")?.focus({ preventScroll: true });
        }
      });
    }

    const hasObserver = "IntersectionObserver" in window;
    if (header && hasObserver) {
      const topMarker = document.createElement("div");
      topMarker.className = "scroll-sentinel";
      topMarker.setAttribute("aria-hidden", "true");
      document.body.prepend(topMarker);
      new IntersectionObserver(([entry]) => {
        header.classList.toggle("is-scrolled", !entry.isIntersecting);
      }).observe(topMarker);
    }

    // Active section scrollspy (in-page hash links only — preserves cross-page active nav items)
    const sections = Array.from(document.querySelectorAll("[data-section]"));
    let activeSectionId;
    let observeSections = () => {};

    const getActivationLine = () =>
      Math.max((header?.offsetHeight || 80) + 40, Math.round(window.innerHeight * 0.32));

    const updateActiveSection = () => {
      if (!sections.length || !hashNavLinks.length) return;

      const activationLine = getActivationLine();
      let activeSection;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > activationLine + 1) break;
        activeSection = section;
      }

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 0 && window.scrollY >= maxScroll - 24) {
        activeSection = sections[sections.length - 1];
      }

      if (activeSection?.id === activeSectionId) return;
      activeSectionId = activeSection?.id;
      hashNavLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${activeSectionId}`;
        link.classList.toggle("is-active", isActive);
        if (isActive) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    };

    if (sections.length && hashNavLinks.length && hasObserver) {
      const endMarker = document.createElement("div");
      endMarker.className = "scroll-sentinel-end";
      endMarker.setAttribute("aria-hidden", "true");
      document.body.append(endMarker);

      let sectionObserver;
      observeSections = () => {
        sectionObserver?.disconnect();
        const line = getActivationLine();
        const below = Math.max(0, window.innerHeight - line - 1);
        sectionObserver = new IntersectionObserver(updateActiveSection, {
          rootMargin: `-${line}px 0px -${below}px 0px`,
        });
        sections.forEach((section) => sectionObserver.observe(section));
      };

      observeSections();
      new IntersectionObserver(updateActiveSection, {
        rootMargin: "0px 0px 48px 0px",
      }).observe(endMarker);
    }

    if (sections.length && hashNavLinks.length) {
      window.addEventListener("resize", () => {
        observeSections();
        updateActiveSection();
      });
      window.addEventListener("scrollend", updateActiveSection);
      window.addEventListener("pageshow", updateActiveSection);
      updateActiveSection();
    }

    // Keep the chosen layout when returning from a case study in this tab.
    const viewSwitch = document.querySelector(".view-switch");
    const projects = document.getElementById("projects");
    if (viewSwitch && projects) {
      const buttons = viewSwitch.querySelectorAll("[data-view]");
      const setProjectView = (view) => {
        projects.classList.toggle("is-list", view === "list");
        buttons.forEach((button) => {
          button.setAttribute("aria-pressed", String(button.dataset.view === view));
        });
      };

      try {
        if (sessionStorage.getItem("projectView") === "list") setProjectView("list");
      } catch {
        // Storage can be disabled. The HTML defaults to grid view.
      }
      buttons.forEach((button) => {
        button.addEventListener("click", () => {
          const view = button.dataset.view;
          setProjectView(view);
          try {
            sessionStorage.setItem("projectView", view);
          } catch {
            // The layout remains usable for this visit.
          }
        });
      });
      viewSwitch.hidden = false;
    }

    // Animate only on first entry from below. Content stays visible by default,
    // including on deep links, in print and when scripts are unavailable.
    if (hasObserver && !reducedMotion.matches) {
      const onEnter = new IntersectionObserver((entries, observer) => {
        for (const { isIntersecting, target, boundingClientRect } of entries) {
          if (!isIntersecting) continue;
          observer.unobserve(target);
          if (reducedMotion.matches || boundingClientRect.top < window.innerHeight * .55) continue;
          target.classList.add("is-entering");
          target.addEventListener("animationend", () => target.classList.remove("is-entering"), { once: true });
        }
      }, { rootMargin: "0px 0px 12px" });
      document.querySelectorAll(
        ".section-head, .project, .timeline li, .about, .contact-intro, .contact-links, " +
        ".case-directory li, .case-outcomes, .case-decision, .case-next, " +
        ".experience-item, .skill-group, .resume-details"
      ).forEach((item) => {
        if (item.getBoundingClientRect().top >= window.innerHeight) onEnter.observe(item);
      });
    }

    const localTime = document.querySelector("[data-local-time]");
    if (localTime) {
      const clock = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Yerevan", hour: "2-digit", minute: "2-digit",
      });
      const updateTime = () => {
        localTime.textContent = clock.format(new Date()) + " UTC+4";
      };
      updateTime();
      window.setInterval(updateTime, 15000);
      window.addEventListener("pageshow", updateTime);
    }

    // Project image lightbox with optional gallery navigation on multi-project pages
    const projectMediaLinks = Array.from(document.querySelectorAll("[data-project-zoom]"));
    const lightbox = document.querySelector("[data-project-lightbox]");
    const lightboxShell = lightbox?.querySelector(".project-lightbox-shell");
    const lightboxImage = lightbox?.querySelector("[data-project-lightbox-image]");
    const lightboxCaption = lightbox?.querySelector("[data-project-lightbox-caption]");
    const lightboxClose = lightbox?.querySelector("[data-project-lightbox-close]");
    let lightboxOpener;
    let lightboxIndex = -1;
    let lightboxCounter;

    const closeLightbox = () => {
      if (lightbox?.open) lightbox.close();
    };

    if (lightbox && lightboxShell && lightboxImage && lightboxCaption && lightboxClose && projectMediaLinks.length) {
      const hasGallery = projectMediaLinks.length > 1;
      let prevButton;
      let nextButton;
      let loadToken = 0;

      const bar = document.createElement("div");
      bar.className = "project-lightbox-bar";

      if (hasGallery) {
        lightbox.classList.add("has-gallery");
        const nav = document.createElement("div");
        nav.className = "project-lightbox-nav";

        prevButton = document.createElement("button");
        prevButton.type = "button";
        prevButton.className = "project-lightbox-btn";
        prevButton.setAttribute("aria-label", "Previous screenshot");
        prevButton.innerHTML = '<span aria-hidden="true">←</span>';

        lightboxCounter = document.createElement("span");
        lightboxCounter.className = "project-lightbox-counter";
        lightboxCounter.setAttribute("aria-live", "polite");

        nextButton = document.createElement("button");
        nextButton.type = "button";
        nextButton.className = "project-lightbox-btn";
        nextButton.setAttribute("aria-label", "Next screenshot");
        nextButton.innerHTML = '<span aria-hidden="true">→</span>';

        nav.append(prevButton, lightboxCounter, nextButton);
        bar.append(nav);
      }

      const zoomButton = document.createElement("button");
      zoomButton.type = "button";
      zoomButton.className = "project-lightbox-zoom";
      zoomButton.setAttribute("aria-pressed", "false");
      zoomButton.setAttribute("aria-label", "Zoom screenshot to 100%");
      zoomButton.textContent = "100%";

      bar.append(zoomButton, lightboxClose);
      lightboxShell.prepend(bar);

      const lightboxFooter = document.createElement("div");
      lightboxFooter.className = "project-lightbox-footer";
      const lightboxCaseLink = document.createElement("a");
      lightboxCaseLink.className = "project-lightbox-case-link";
      lightboxCaseLink.hidden = true;
      lightboxCaption.replaceWith(lightboxFooter);
      lightboxFooter.append(lightboxCaption, lightboxCaseLink);

      const setLightboxZoomed = (nextZoomed) => {
        lightbox.classList.toggle("is-zoomed", nextZoomed);
        zoomButton.setAttribute("aria-pressed", String(nextZoomed));
        zoomButton.setAttribute("aria-label", nextZoomed ? "Fit screenshot to screen" : "Zoom screenshot to 100%");
        zoomButton.textContent = nextZoomed ? "Fit" : "100%";
        lightbox.scrollTo(0, 0);
      };

      const getLightboxCaption = (link, figure, preview) => {
        const explicitCaption = link.getAttribute("data-lightbox-caption")?.trim();
        if (explicitCaption) return explicitCaption;

        const caption = figure.querySelector("figcaption");
        if (caption && !caption.classList.contains("project-figure-meta")) {
          const previewCaption = (caption.firstElementChild || caption).textContent.trim();
          if (previewCaption) return previewCaption;
        }

        return preview.alt?.trim() || "";
      };

      const showLightboxAt = (index) => {
        const normalized = ((index % projectMediaLinks.length) + projectMediaLinks.length) % projectMediaLinks.length;
        const link = projectMediaLinks[normalized];
        const figure = link?.closest("figure");
        const preview = figure?.querySelector("img");
        if (!link || !preview) return false;

        lightboxIndex = normalized;
        setLightboxZoomed(false);

        if (lightboxCounter) {
          lightboxCounter.textContent = `${normalized + 1} / ${projectMediaLinks.length}`;
        }

        const token = ++loadToken;
        const previewSrc = preview.currentSrc || preview.src;
        const fullSrc = link.href;

        lightboxImage.classList.add("is-switching");
        lightboxImage.classList.remove("is-loading");
        lightboxImage.src = previewSrc;
        lightboxImage.alt = preview.alt;
        window.requestAnimationFrame(() => {
          if (loadToken === token) lightboxImage.classList.remove("is-switching");
        });

        if (fullSrc && fullSrc !== previewSrc) {
          lightboxImage.classList.add("is-loading");
          lightbox.setAttribute("aria-busy", "true");
          const fullImage = new Image();
          const finishLoad = () => {
            if (loadToken !== token) return;
            lightboxImage.classList.remove("is-loading");
            lightbox.removeAttribute("aria-busy");
          };
          fullImage.addEventListener("load", () => {
            if (loadToken === token) {
              lightboxImage.src = fullSrc;
            }
            finishLoad();
          });
          fullImage.addEventListener("error", finishLoad);
          fullImage.src = fullSrc;
          if (fullImage.complete && fullImage.naturalWidth > 0) {
            if (loadToken === token) {
              lightboxImage.src = fullSrc;
            }
            finishLoad();
          }
        } else {
          lightbox.removeAttribute("aria-busy");
        }

        lightboxCaption.textContent = getLightboxCaption(link, figure, preview);

        const caseHref = link.getAttribute("data-lightbox-href")?.trim();
        if (caseHref) {
          const caseLabel = link.getAttribute("data-lightbox-link-label")?.trim() || "Read case study";
          const arrow = document.createElement("span");
          arrow.setAttribute("aria-hidden", "true");
          arrow.textContent = "→";
          lightboxCaseLink.href = caseHref;
          lightboxCaseLink.textContent = "";
          lightboxCaseLink.append(document.createTextNode(`${caseLabel} `), arrow);
          lightboxCaseLink.hidden = false;
        } else {
          lightboxCaseLink.hidden = true;
          lightboxCaseLink.removeAttribute("href");
        }

        return true;
      };

      projectMediaLinks.forEach((link, index) => {
        link.addEventListener("click", (event) => {
          if (
            typeof lightbox.showModal !== "function" ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }

          event.preventDefault();
          if (!showLightboxAt(index)) return;
          lightboxOpener = link;
          document.documentElement.classList.add("lightbox-open");
          document.body.classList.add("lightbox-open");
          lightbox.showModal();
          lightbox.scrollTo(0, 0);
          lightboxClose.focus();
        });
      });

      zoomButton.addEventListener("click", () => {
        setLightboxZoomed(!lightbox.classList.contains("is-zoomed"));
      });

      const mobileLightboxMedia = window.matchMedia("(max-width: 760px)");
      const syncLightboxZoomMode = () => {
        if (!mobileLightboxMedia.matches && lightbox.classList.contains("is-zoomed")) {
          setLightboxZoomed(false);
        }
      };
      if (mobileLightboxMedia.addEventListener) {
        mobileLightboxMedia.addEventListener("change", syncLightboxZoomMode);
      } else if (mobileLightboxMedia.addListener) {
        mobileLightboxMedia.addListener(syncLightboxZoomMode);
      }

      prevButton?.addEventListener("click", () => showLightboxAt(lightboxIndex - 1));
      nextButton?.addEventListener("click", () => showLightboxAt(lightboxIndex + 1));

      lightbox.addEventListener("keydown", (event) => {
        if (!hasGallery || !lightbox.open) return;
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          showLightboxAt(lightboxIndex - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          showLightboxAt(lightboxIndex + 1);
        } else if (event.key === "Home") {
          event.preventDefault();
          showLightboxAt(0);
        } else if (event.key === "End") {
          event.preventDefault();
          showLightboxAt(projectMediaLinks.length - 1);
        }
      });

      if (hasGallery) {
        let touchStartX = 0;
        let touchStartY = 0;
        let trackingSwipe = false;

        lightbox.addEventListener(
          "touchstart",
          (event) => {
            if (!lightbox.open || lightbox.classList.contains("is-zoomed") || event.touches.length !== 1) {
              trackingSwipe = false;
              return;
            }
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
            trackingSwipe = true;
          },
          { passive: true },
        );

        lightbox.addEventListener(
          "touchcancel",
          () => {
            trackingSwipe = false;
          },
          { passive: true },
        );

        lightbox.addEventListener(
          "touchend",
          (event) => {
            if (!trackingSwipe || !lightbox.open || lightbox.classList.contains("is-zoomed")) {
              trackingSwipe = false;
              return;
            }
            trackingSwipe = false;
            const touch = event.changedTouches[0];
            if (!touch) return;
            const deltaX = touch.clientX - touchStartX;
            const deltaY = touch.clientY - touchStartY;
            if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
              showLightboxAt(lightboxIndex + (deltaX < 0 ? 1 : -1));
            }
          },
          { passive: true },
        );
      }

      lightboxClose.addEventListener("click", closeLightbox);
      lightbox.addEventListener("click", (event) => {
        if (event.target instanceof Element && !event.target.closest("img, button, a")) {
          closeLightbox();
        }
      });
      lightbox.addEventListener("close", () => {
        loadToken += 1;
        setLightboxZoomed(false);
        lightboxImage.classList.remove("is-loading", "is-switching");
        lightbox.removeAttribute("aria-busy");
        document.documentElement.classList.remove("lightbox-open");
        document.body.classList.remove("lightbox-open");
        lightboxImage.removeAttribute("src");
        lightboxImage.alt = "";
        lightboxCaption.textContent = "";
        lightboxCaseLink.hidden = true;
        lightboxCaseLink.removeAttribute("href");
        lightboxOpener?.focus({ preventScroll: true });
        lightboxOpener = undefined;
        lightboxIndex = -1;
      });
    }

    // Intro video modal
    const introLinks = Array.from(document.querySelectorAll("[data-intro-open]"));
    const introBox = document.querySelector("[data-intro-lightbox]");
    const introVideo = introBox?.querySelector("[data-intro-video]");
    const introClose = introBox?.querySelector("[data-intro-close]");
    let introTrigger;

    if (introLinks.length && introBox && introVideo && introClose && typeof introBox.showModal === "function") {
      introLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
          event.preventDefault();
          introTrigger = link;
          document.documentElement.classList.add("lightbox-open");
          document.body.classList.add("lightbox-open");
          introBox.showModal();
          introVideo.focus({ preventScroll: true });
          if (!reducedMotion.matches) {
            introVideo.play().catch(() => {});
          }
        });
      });

      document.addEventListener("visibilitychange", () => {
        if (document.hidden && introBox.open && !introVideo.paused) {
          introVideo.pause();
        }
      });

      introClose.addEventListener("click", () => introBox.close());
      introBox.addEventListener("click", (event) => {
        if (event.target instanceof Element && !event.target.closest("video, button")) {
          introBox.close();
        }
      });
      introBox.addEventListener("close", () => {
        introVideo.pause();
        introVideo.currentTime = 0;
        document.documentElement.classList.remove("lightbox-open");
        document.body.classList.remove("lightbox-open");
        introTrigger?.focus({ preventScroll: true });
        introTrigger = undefined;
      });
    }

    // One-click email copy (supports contact block, mobile menu utility, and web résumé)
    const copyButtons = Array.from(document.querySelectorAll("[data-copy-email]"));
    let copyToast = document.querySelector("[data-copy-toast]");
    const primaryEmailLink = document.querySelector('.contact-email-row a[href^="mailto:"], a[href^="mailto:"]');
    let toastTimer;
    const buttonResetTimers = new WeakMap();

    const ensureCopyToast = () => {
      if (copyToast && copyToast.isConnected) return copyToast;
      const toast = document.createElement("div");
      toast.className = "copy-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.setAttribute("aria-atomic", "true");
      toast.setAttribute("data-copy-toast", "");
      document.body.append(toast);
      copyToast = toast;
      return toast;
    };

    if (copyButtons.length) {
      ensureCopyToast();
    }

    const showCopyStatus = (message, duration = 2400) => {
      const toast = ensureCopyToast();
      if (!toast) return;
      window.clearTimeout(toastTimer);
      toast.textContent = "";
      toast.classList.remove("is-visible");
      window.requestAnimationFrame(() => {
        toast.textContent = message;
        toast.classList.add("is-visible");
        toastTimer = window.setTimeout(
          () => toast.classList.remove("is-visible"),
          duration,
        );
      });
    };

    const getEmailAddress = (button) => {
      const explicit = button?.getAttribute("data-copy-email");
      if (explicit) return explicit;
      const nearbyLink = button?.closest(".contact-email-row")?.querySelector('a[href^="mailto:"]') || primaryEmailLink;
      const mailto = nearbyLink?.getAttribute("href") || "";
      const encodedAddress = mailto.replace(/^mailto:/i, "").split("?", 1)[0];
      try {
        return decodeURIComponent(encodedAddress);
      } catch (_error) {
        return encodedAddress;
      }
    };

    const copyEmail = async (button) => {
      const email = getEmailAddress(button);
      if (!email) {
        showCopyStatus("Could not find the email address", 3200);
        return;
      }

      let copied = false;
      try {
        if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch (_error) {
        const previousFocus = document.activeElement;
        const input = document.createElement("textarea");
        input.value = email;
        input.setAttribute("readonly", "");
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.focus();
        input.select();

        try {
          copied = document.execCommand("copy");
        } catch (_fallbackError) {
          copied = false;
        } finally {
          input.remove();
          if (previousFocus instanceof HTMLElement) {
            previousFocus.focus({ preventScroll: true });
          }
        }
      }

      showCopyStatus(
        copied ? "Email copied to clipboard" : "Could not copy. Select the email address.",
        copied ? 2400 : 3200,
      );

      if (button) {
        const labelTarget = button.querySelector("[data-copy-label]") || button;
        const defaultLabel = button.dataset.defaultLabel || labelTarget.textContent.trim() || "Copy";
        button.dataset.defaultLabel = defaultLabel;
        if (!("defaultAriaLabel" in button.dataset)) {
          button.dataset.defaultAriaLabel = button.getAttribute("aria-label") || "";
        }
        const defaultAriaLabel = button.dataset.defaultAriaLabel;
        const restoreAriaLabel = () => {
          if (defaultAriaLabel) button.setAttribute("aria-label", defaultAriaLabel);
          else button.removeAttribute("aria-label");
        };

        window.clearTimeout(buttonResetTimers.get(button));
        if (copied) {
          button.classList.add("is-copied");
          labelTarget.textContent = "Copied";
          button.setAttribute("aria-label", "Email address copied");
          const timer = window.setTimeout(() => {
            button.classList.remove("is-copied");
            labelTarget.textContent = defaultLabel;
            restoreAriaLabel();
          }, 2400);
          buttonResetTimers.set(button, timer);
        } else {
          button.classList.remove("is-copied");
          labelTarget.textContent = defaultLabel;
          restoreAriaLabel();
        }
      }
    };

    copyButtons.forEach((button) => {
      button.addEventListener("click", () => copyEmail(button));
    });

    const year = document.querySelector("[data-year]");
    if (year) year.textContent = String(new Date().getFullYear());

    window.requestAnimationFrame(() => {
      document.documentElement.classList.add("js-ready");
    });
  };

  try {
    initializeEnhancements();
  } catch (error) {
    document.documentElement.classList.remove("js", "js-ready");
    console.error("Progressive enhancements could not be initialized.", error);
  }
})();
