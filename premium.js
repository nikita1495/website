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


  // Интерактивный помощник выбора формата: ответы остаются в браузере и не отправляются.
  document.querySelectorAll("[data-format-finder]").forEach(function (root) {
    const stage = root.querySelector("[data-finder-stage]");
    const progress = root.querySelector("[data-finder-progress]");
    const stepLabel = root.querySelector("[data-finder-step-label]");
    const backButton = root.querySelector("[data-finder-back]");
    if (!stage || !progress || !stepLabel || !backButton) return;

    const questions = [
      {
        eyebrow: "01 — ОТПРАВНАЯ ТОЧКА",
        title: "Что вам сейчас ближе всего?",
        hint: "Выберите вариант, который точнее описывает ваш запрос.",
        answers: [
          ["guide","Хочу разобраться самостоятельно","В своём темпе, шаг за шагом."],
          ["consultations","Хочу личного внимания и диалога","Обсудить свою ситуацию со Светланой."],
          ["detox","Мне ближе готовая программа","Понятная структура и отдельный продукт."],
          ["club","Хочу регулярности и сообщества","Практики и пространство клуба."]
        ]
      },
      {
        eyebrow: "02 — КАК ВАМ КОМФОРТНЕЕ",
        title: "Какой способ участия вам ближе?",
        hint: "Подумайте, какая поддержка сейчас была бы уместна.",
        answers: [
          ["guide","Самостоятельно","Хочу изучать материалы без личного сопровождения."],
          ["consultations","В личном диалоге","Для меня важна возможность обсудить свой запрос."],
          ["club","Вместе с сообществом","Мне близки регулярные практики и общение."],
          ["detox","По готовой программе","Предпочитаю заранее подготовленную структуру."]
        ]
      },
      {
        eyebrow: "03 — ВАШ РИТМ",
        title: "Какой ритм участия вам подходит?",
        hint: "Здесь нет правильного ответа — ориентируйтесь на свои возможности.",
        answers: [
          ["guide","В удобное для меня время","Хочу возвращаться к материалам самостоятельно."],
          ["consultations","По согласованному графику","Готов(а) выделять время на личные консультации."],
          ["detox","Пройти отдельную программу","Хочу сначала изучить содержание и условия."],
          ["club","Регулярно возвращаться к практике","Мне важно постоянное пространство участия."]
        ]
      }
    ];
    const products = {
      guide: {
        name: "Практическое руководство «5 ключей»",
        price: "1 000 ₽",
        priceNote: "Единоразовая покупка",
        description: "Пять последовательных тем о повторяющихся сценариях и автоматических реакциях. Самостоятельная работа в удобном темпе.",
        url: "guide.html",
        cta: "Посмотреть программу"
      },
      consultations: {
        name: "Личные консультации со Светланой",
        price: "2 000 ₽",
        priceNote: "Стоимость консультации",
        description: "Индивидуальная работа с вашим запросом и поддержка в Telegram на протяжении согласованного периода. Уточните доступность и условия до записи.",
        url: "consultations.html",
        cta: "Посмотреть формат"
      },
      detox: {
        name: "Детокс-программа",
        price: "1 490 ₽",
        priceNote: "Стоимость программы",
        description: "Отдельная авторская программа с заранее определённым содержанием. Перед решением ознакомьтесь с описанием, составом и условиями участия.",
        url: "detox.html",
        cta: "Изучить программу"
      },
      club: {
        name: "Клуб Светланы",
        price: "1 790 ₽",
        priceNote: "Подписка на клуб",
        description: "Закрытое пространство с практиками, тематическими встречами и сообществом. Посмотрите условия доступа и период подписки.",
        url: "club.html",
        cta: "Посмотреть клуб"
      }
    };
    let step = 0;
    let answers = [];

    function renderQuestion() {
      const question = questions[step];
      stepLabel.textContent = "ШАГ 0" + (step + 1) + " / 03";
      progress.style.width = ((step + 1) / 3 * 100) + "%";
      backButton.hidden = step === 0;
      stage.replaceChildren();

      const eyebrow = document.createElement("p");
      eyebrow.className = "finder-question-index";
      eyebrow.textContent = question.eyebrow;
      const title = document.createElement("h3");
      title.className = "finder-question";
      title.textContent = question.title;
      const hint = document.createElement("p");
      hint.className = "finder-hint";
      hint.textContent = question.hint;
      const options = document.createElement("div");
      options.className = "finder-options";

      question.answers.forEach(function (answer, index) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "finder-option";
        button.dataset.finderAnswer = answer[0];

        const number = document.createElement("span");
        number.className = "finder-option-number";
        number.textContent = String(index + 1).padStart(2, "0");
        const copy = document.createElement("span");
        const strong = document.createElement("strong");
        strong.textContent = answer[1];
        const small = document.createElement("small");
        small.textContent = answer[2];
        copy.append(strong, small);
        const arrow = document.createElement("span");
        arrow.className = "finder-option-arrow";
        arrow.textContent = "↗";
        button.append(number, copy, arrow);
        button.addEventListener("click", function () {
          answers[step] = answer[0];
          if (step < questions.length - 1) {
            step += 1;
            renderQuestion();
          } else {
            renderResult();
          }
        });
        options.appendChild(button);
      });
      stage.append(eyebrow, title, hint, options);
      stage.classList.remove("finder-stage-enter");
      void stage.offsetWidth;
      stage.classList.add("finder-stage-enter");
    }

    function renderResult() {
      const scores = { guide: 0, consultations: 0, detox: 0, club: 0 };
      answers.forEach(function (answer) { scores[answer] += 1; });
      const order = ["guide", "consultations", "detox", "club"];
      const winner = order.reduce(function (best, key) {
        return scores[key] > scores[best] ? key : best;
      }, answers[0] || order[0]);
      const product = products[winner];

      stepLabel.textContent = "ВАШ ОРИЕНТИР";
      progress.style.width = "100%";
      backButton.hidden = false;
      stage.replaceChildren();

      const result = document.createElement("div");
      result.className = "finder-result";
      const eyebrow = document.createElement("p");
      eyebrow.className = "finder-result-label";
      eyebrow.textContent = "ВОЗМОЖНО, ВАМ ПОДОЙДЁТ";
      const title = document.createElement("h3");
      title.textContent = product.name;
      const description = document.createElement("p");
      description.className = "finder-result-description";
      description.textContent = product.description;
      const card = document.createElement("div");
      card.className = "finder-result-card";
      const copy = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = product.name;
      const note = document.createElement("small");
      note.textContent = product.priceNote;
      copy.append(name, note);
      const price = document.createElement("span");
      price.className = "finder-result-price";
      price.textContent = product.price;
      card.append(copy, price);

      const actions = document.createElement("div");
      actions.className = "finder-result-actions";
      const link = document.createElement("a");
      link.className = "button button-dark";
      link.href = product.url;
      link.textContent = product.cta + " ↗";
      const reset = document.createElement("button");
      reset.type = "button";
      reset.className = "finder-reset";
      reset.textContent = "Пройти ещё раз";
      reset.addEventListener("click", function () {
        step = 0;
        answers = [];
        renderQuestion();
      });
      const telegram = document.createElement("a");
      telegram.className = "finder-telegram-link";
      telegram.href = "https://t.me/SvetlanaGrebenyuk_Bot";
      telegram.target = "_blank";
      telegram.rel = "noopener noreferrer";
      telegram.textContent = "Задать вопрос в Telegram ↗";
      actions.append(link, telegram, reset);

      const disclaimer = document.createElement("p");
      disclaimer.className = "finder-result-note";
      disclaimer.textContent = "Это предварительная рекомендация по вашим ответам, а не обязательное решение. Сравните содержание и условия на странице программы. Ответы не сохраняются и не отправляются.";
      result.append(eyebrow, title, description, card, actions, disclaimer);
      stage.appendChild(result);
      stage.classList.remove("finder-stage-enter");
      void stage.offsetWidth;
      stage.classList.add("finder-stage-enter");
    }

    backButton.addEventListener("click", function () {
      if (step > 0) {
        step -= 1;
        renderQuestion();
      } else {
        answers = [];
        renderQuestion();
      }
    });
    renderQuestion();
  });

});
