document.addEventListener("DOMContentLoaded", function () {
  document.documentElement.classList.add("js-ready");
  const year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");

  if (toggle && nav) {
    const closeMenu = function () {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Открыть меню");
    };

    toggle.addEventListener("click", function () {
      const isOpen = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });

    document.addEventListener("click", function (event) {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
  }

  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealItems.forEach(function (item) { observer.observe(item); });
  } else {
    revealItems.forEach(function (item) { item.classList.add("is-visible"); });
  }

  // The "О Светлане" gallery is driven by the separate ABOUT_SVETLANA_FEED list.
  const aboutFeedRoot = document.querySelector("[data-about-feed]");
  const aboutFeedItems = window.ABOUT_SVETLANA_FEED;
  if (aboutFeedRoot && Array.isArray(aboutFeedItems) && aboutFeedItems.length) {
    const viewport = aboutFeedRoot.querySelector("[data-about-feed-viewport]");
    const track = aboutFeedRoot.querySelector("[data-about-feed-track]");
    const typeLabel = aboutFeedRoot.querySelector("[data-about-feed-type]");
    const titleLabel = aboutFeedRoot.querySelector("[data-about-feed-title]");
    const descriptionLabel = aboutFeedRoot.querySelector("[data-about-feed-description]");
    const countLabel = aboutFeedRoot.querySelector("[data-about-feed-count]");
    const progressBar = aboutFeedRoot.querySelector("[data-about-feed-progress]");
    const items = aboutFeedItems.filter(function (item) {
      return item && (item.type === "video" || item.type === "image") && item.src;
    });

    // One copy at each end lets the active item always have a neighbor on both sides.
    const renderItems = items.length > 1
      ? [items[items.length - 1]].concat(items, [items[0]])
      : items.slice();
    let activeIndex = 0;
    let activeRenderIndex = items.length > 1 ? 1 : 0;
    let scrollFrame = false;
    let programmaticScroll = false;
    let programmaticScrollTimer;

    function itemIndexForPosition(position) {
      if (items.length <= 1) return 0;
      return (position - 1 + items.length) % items.length;
    }

    function createImage(item) {
      const image = document.createElement("img");
      image.src = item.type === "video" ? (item.poster || "assets/avatar.jpg") : item.src;
      image.alt = item.alt || item.title || "Материал о Светлане";
      image.loading = "lazy";
      image.addEventListener("load", function () {
        const frame = image.closest(".about-feed-media");
        if (frame && image.naturalWidth > image.naturalHeight * 1.2) {
          frame.dataset.orientation = "landscape";
        }
      });
      return image;
    }

    function updateSlide(slide, item, index, isActive) {
      slide.classList.toggle("is-active", isActive);
      slide.setAttribute("aria-current", isActive ? "true" : "false");
      const frame = slide.querySelector(".about-feed-media");
      frame.replaceChildren();
      frame.dataset.orientation = "portrait";

      if (item.type === "video" && isActive) {
        const video = document.createElement("video");
        video.className = "about-feed-video";
        video.controls = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.src = item.src;
        video.setAttribute("aria-label", item.alt || item.title || "Видео о Светлане");
        video.style.setProperty("--feed-crop-top", item.cropTop || "0px");
        if (item.poster) video.poster = item.poster;
        video.addEventListener("loadedmetadata", function () {
          if (video.videoWidth > video.videoHeight * 1.2) {
            frame.dataset.orientation = "landscape";
          }
        });
        frame.appendChild(video);
      } else {
        frame.appendChild(createImage(item));
      }

      if (!isActive) {
        const select = document.createElement("button");
        select.type = "button";
        select.className = "about-feed-select";
        select.setAttribute("aria-label", "Открыть материал: " + (item.title || "без названия"));
        select.textContent = item.type === "video" ? "▶" : "↗";
        select.addEventListener("click", function () { setActive(index, true); });
        frame.appendChild(select);
      }
    }

    function updateCaption() {
      const item = items[activeIndex];
      typeLabel.textContent = item.type === "video" ? "ВИДЕО" : "ФОТО";
      titleLabel.textContent = item.title || "О Светлане";
      descriptionLabel.textContent = item.description || "";
      countLabel.textContent = String(activeIndex + 1).padStart(2, "0") + " / " + String(items.length).padStart(2, "0");
    }

    function updateScrollProgress() {
      if (!progressBar) return;
      const maxScroll = Math.max(1, viewport.scrollWidth - viewport.clientWidth);
      const ratio = Math.max(0, Math.min(1, viewport.scrollLeft / maxScroll));
      progressBar.style.transform = "translateX(" + (ratio * 194) + "%)";
    }

    function centerSlide(renderIndex, smooth) {
      const slide = track.querySelector('[data-render-index="' + renderIndex + '"]');
      if (!slide) return;
      const slideRect = slide.getBoundingClientRect();
      const viewportRect = viewport.getBoundingClientRect();
      const left = viewport.scrollLeft + slideRect.left - viewportRect.left
        + slideRect.width / 2 - viewport.clientWidth / 2;
      programmaticScroll = true;
      window.clearTimeout(programmaticScrollTimer);
      viewport.scrollTo({ left: left, behavior: smooth ? "smooth" : "auto" });
      programmaticScrollTimer = window.setTimeout(function () {
        programmaticScroll = false;
      }, smooth ? 850 : 80);
    }

    function setActive(nextIndex, moveViewport, renderPosition) {
      activeIndex = (nextIndex + items.length) % items.length;
      activeRenderIndex = typeof renderPosition === "number"
        ? renderPosition
        : (items.length > 1 ? activeIndex + 1 : 0);

      track.querySelectorAll(".about-feed-slide").forEach(function (slide, position) {
        const realIndex = itemIndexForPosition(position);
        updateSlide(slide, renderItems[position], realIndex, position === activeRenderIndex);
      });
      updateCaption();

      if (moveViewport) {
        window.requestAnimationFrame(function () { centerSlide(activeRenderIndex, true); });
      }
    }

    renderItems.forEach(function (item, position) {
      const realIndex = itemIndexForPosition(position);
      const slide = document.createElement("article");
      slide.className = "about-feed-slide";
      slide.dataset.feedIndex = String(realIndex);
      slide.dataset.renderIndex = String(position);
      const frame = document.createElement("div");
      frame.className = "about-feed-media";
      slide.appendChild(frame);
      updateSlide(slide, item, realIndex, position === activeRenderIndex);
      track.appendChild(slide);
    });

    // Mouse users can drag the strip; touch users use the browser's native swipe.
    let dragStartX = 0;
    let dragStartScroll = 0;
    let isDragging = false;

    viewport.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "mouse" || (event.target.closest && event.target.closest("video, button"))) return;
      isDragging = true;
      dragStartX = event.clientX;
      dragStartScroll = viewport.scrollLeft;
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture(event.pointerId);
    });

    viewport.addEventListener("pointermove", function (event) {
      if (!isDragging) return;
      viewport.scrollLeft = dragStartScroll - (event.clientX - dragStartX);
    });

    function stopDragging() {
      isDragging = false;
      viewport.classList.remove("is-dragging");
    }
    viewport.addEventListener("pointerup", stopDragging);
    viewport.addEventListener("pointercancel", stopDragging);
    viewport.addEventListener("lostpointercapture", stopDragging);

    viewport.addEventListener("scroll", function () {
      updateScrollProgress();
      if (scrollFrame || programmaticScroll) return;
      scrollFrame = true;
      window.requestAnimationFrame(function () {
        scrollFrame = false;
        const center = viewport.getBoundingClientRect().left + viewport.clientWidth / 2;
        let nearestPosition = activeRenderIndex;
        let nearestDistance = Infinity;
        track.querySelectorAll(".about-feed-slide").forEach(function (slide, position) {
          const rect = slide.getBoundingClientRect();
          const distance = Math.abs((rect.left + rect.width / 2) - center);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestPosition = position;
          }
        });

        if (nearestPosition !== activeRenderIndex) {
          const realIndex = itemIndexForPosition(nearestPosition);
          const isEdgeCopy = items.length > 1 &&
            (nearestPosition === 0 || nearestPosition === items.length + 1);
          setActive(realIndex, false, nearestPosition);
          if (isEdgeCopy) {
            window.requestAnimationFrame(function () {
              centerSlide(realIndex + 1, false);
              activeRenderIndex = realIndex + 1;
              track.querySelectorAll(".about-feed-slide").forEach(function (slide, position) {
                slide.classList.toggle("is-active", position === activeRenderIndex);
                slide.setAttribute("aria-current", position === activeRenderIndex ? "true" : "false");
              });
            });
          }
        }
      });
    });

    viewport.addEventListener("wheel", function (event) {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && viewport.scrollWidth > viewport.clientWidth) {
        event.preventDefault();
        viewport.scrollLeft += event.deltaY;
      }
    }, { passive: false });

    viewport.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        setActive(activeIndex - 1, true);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        setActive(activeIndex + 1, true);
      }
    });

    updateCaption();
    window.requestAnimationFrame(function () {
      centerSlide(activeRenderIndex, false);
      updateScrollProgress();
    });
  }

});
