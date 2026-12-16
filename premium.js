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

  // Галерея материалов о Светлане: свайп, клавиатура и боковые кнопки используют одну логику.
  const aboutFeedRoot = document.querySelector("[data-about-feed]");
  const aboutFeedItems = window.ABOUT_SVETLANA_FEED;
  if (aboutFeedRoot && Array.isArray(aboutFeedItems) && aboutFeedItems.length) {
    const viewport = aboutFeedRoot.querySelector("[data-about-feed-viewport]");
    const track = aboutFeedRoot.querySelector("[data-about-feed-track]");
    const prevButton = aboutFeedRoot.querySelector("[data-about-feed-prev]");
    const nextButton = aboutFeedRoot.querySelector("[data-about-feed-next]");
    const typeLabel = aboutFeedRoot.querySelector("[data-about-feed-type]");
    const titleLabel = aboutFeedRoot.querySelector("[data-about-feed-title]");
    const descriptionLabel = aboutFeedRoot.querySelector("[data-about-feed-description]");
    const countLabel = aboutFeedRoot.querySelector("[data-about-feed-count]");
    const progressBar = aboutFeedRoot.querySelector("[data-about-feed-progress]");
    const items = aboutFeedItems.filter(function (item) {
      return item && (item.type === "video" || item.type === "image") && item.src;
    });

    if (viewport && track && items.length) {
      // Клон последнего и первого элементов создаёт бесшовный переход через границы.
      const renderItems = items.length > 1
        ? [items[items.length - 1]].concat(items, [items[0]])
        : items.slice();
      let activeIndex = 0;
      let activeRenderIndex = items.length > 1 ? 1 : 0;
      let programmaticScroll = false;
      let programmaticTimer = 0;
      let settleTimer = 0;
      let isDragging = false;
      let dragStartX = 0;
      let dragStartScroll = 0;

      function modulo(value, length) {
        return ((value % length) + length) % length;
      }

      function itemIndexForPosition(position) {
        if (items.length <= 1) return 0;
        return modulo(position - 1, items.length);
      }

      function createImage(item) {
        const image = document.createElement("img");
        image.src = item.type === "video" ? (item.poster || "avatar.jpg") : item.src;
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

      function updateSlide(slide, item, isActive) {
        slide.classList.toggle("is-active", isActive);
        slide.setAttribute("aria-current", isActive ? "true" : "false");
        const frame = slide.querySelector(".about-feed-media");
        if (!frame) return;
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
      }

      function updateCaption() {
        const item = items[activeIndex];
        if (typeLabel) typeLabel.textContent = item.type === "video" ? "ВИДЕО" : "ФОТО";
        if (titleLabel) titleLabel.textContent = item.title || "О Светлане";
        if (descriptionLabel) descriptionLabel.textContent = item.description || "";
        if (countLabel) {
          countLabel.textContent = String(activeIndex + 1).padStart(2, "0")
            + " / " + String(items.length).padStart(2, "0");
        }
        updateProgress();
      }

      function updateProgress() {
        if (!progressBar) return;
        const ratio = items.length > 1 ? activeIndex / (items.length - 1) : 0;
        progressBar.style.transform = "translateX(" + (ratio * 194) + "%)";
      }

      function updateActive(nextIndex, renderPosition) {
        activeIndex = modulo(nextIndex, items.length);
        activeRenderIndex = typeof renderPosition === "number"
          ? renderPosition
          : (items.length > 1 ? activeIndex + 1 : 0);

        track.querySelectorAll(".about-feed-slide").forEach(function (slide, position) {
          updateSlide(slide, renderItems[position], position === activeRenderIndex);
        });
        updateCaption();
      }

      function centerSlide(renderPosition, smooth) {
        const slide = track.querySelector('[data-render-index="' + renderPosition + '"]');
        if (!slide) return;
        const left = slide.offsetLeft + slide.offsetWidth / 2 - viewport.clientWidth / 2;
        programmaticScroll = true;
        window.clearTimeout(programmaticTimer);
        if (smooth && typeof viewport.scrollTo === "function") {
          viewport.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
        } else {
          viewport.scrollLeft = Math.max(0, left);
        }
        programmaticTimer = window.setTimeout(function () {
          programmaticScroll = false;
        }, smooth ? 700 : 120);
      }

      function goTo(nextIndex, smooth) {
        const normalized = modulo(nextIndex, items.length);
        const useSmooth = smooth !== false;
        let renderPosition = items.length > 1 ? normalized + 1 : 0;
        let recenterPosition = null;

        if (items.length > 1 && nextIndex < 0 && activeIndex === 0) {
          // Кнопка «назад» проходит через левый клон последнего элемента.
          renderPosition = 0;
          recenterPosition = items.length;
        } else if (items.length > 1 && nextIndex >= items.length && activeIndex === items.length - 1) {
          // Кнопка «вперёд» проходит через правый клон первого элемента.
          renderPosition = items.length + 1;
          recenterPosition = 1;
        }

        updateActive(normalized, renderPosition);
        centerSlide(renderPosition, useSmooth);

        if (recenterPosition !== null && useSmooth) {
          window.setTimeout(function () {
            if (activeIndex !== normalized || activeRenderIndex !== renderPosition) return;
            updateActive(normalized, recenterPosition);
            centerSlide(recenterPosition, false);
          }, 680);
        }
      }

      function nearestRenderPosition() {
        const center = viewport.scrollLeft + viewport.clientWidth / 2;
        let nearestPosition = activeRenderIndex;
        let nearestDistance = Infinity;
        track.querySelectorAll(".about-feed-slide").forEach(function (slide, position) {
          const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
          const distance = Math.abs(slideCenter - center);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestPosition = position;
          }
        });
        return nearestPosition;
      }

      function syncAfterSwipe() {
        if (programmaticScroll) return;
        const position = nearestRenderPosition();
        const edgeClone = items.length > 1
          && (position === 0 || position === items.length + 1);
        const realIndex = itemIndexForPosition(position);

        if (edgeClone) {
          // Перемещаемся с клона на тот же оригинал без анимации — пользователь не видит скачка.
          const originalPosition = realIndex + 1;
          updateActive(realIndex, originalPosition);
          centerSlide(originalPosition, false);
        } else if (position !== activeRenderIndex) {
          updateActive(realIndex, position);
        }
      }

      function scheduleSwipeSync() {
        if (programmaticScroll) return;
        window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(syncAfterSwipe, 140);
      }

      renderItems.forEach(function (item, position) {
        const slide = document.createElement("article");
        slide.className = "about-feed-slide";
        slide.dataset.feedIndex = String(itemIndexForPosition(position));
        slide.dataset.renderIndex = String(position);
        const frame = document.createElement("div");
        frame.className = "about-feed-media";
        slide.appendChild(frame);
        updateSlide(slide, item, position === activeRenderIndex);
        track.appendChild(slide);
      });

      if (prevButton) {
        prevButton.addEventListener("click", function () { goTo(activeIndex - 1, true); });
        prevButton.hidden = items.length < 2;
      }
      if (nextButton) {
        nextButton.addEventListener("click", function () { goTo(activeIndex + 1, true); });
        nextButton.hidden = items.length < 2;
      }

      // На телефонах остаётся нативный горизонтальный свайп; на компьютере можно тянуть мышью.
      viewport.addEventListener("pointerdown", function (event) {
        if (event.pointerType !== "mouse" || (event.target.closest && event.target.closest("video, button"))) return;
        isDragging = true;
        dragStartX = event.clientX;
        dragStartScroll = viewport.scrollLeft;
        viewport.classList.add("is-dragging");
        if (viewport.setPointerCapture) viewport.setPointerCapture(event.pointerId);
      });
      viewport.addEventListener("pointermove", function (event) {
        if (!isDragging) return;
        viewport.scrollLeft = dragStartScroll - (event.clientX - dragStartX);
      });
      function stopDragging() {
        if (!isDragging) return;
        isDragging = false;
        viewport.classList.remove("is-dragging");
        scheduleSwipeSync();
      }
      viewport.addEventListener("pointerup", stopDragging);
      viewport.addEventListener("pointercancel", stopDragging);
      viewport.addEventListener("lostpointercapture", stopDragging);

      viewport.addEventListener("scroll", function () {
        scheduleSwipeSync();
      }, { passive: true });
      viewport.addEventListener("scrollend", syncAfterSwipe);

      viewport.addEventListener("keydown", function (event) {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goTo(activeIndex - 1, true);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          goTo(activeIndex + 1, true);
        }
      });

      // Первый оригинальный материал центрируется сразу после расчёта размеров страницы.
      updateActive(0, items.length > 1 ? 1 : 0);
      window.requestAnimationFrame(function () {
        centerSlide(items.length > 1 ? 1 : 0, false);
      });
    }
  }

});
