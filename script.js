/* =========================================
   SARALPAD — FRONTEND JAVASCRIPT
   No libraries or npm packages required.
========================================= */

(() => {
  "use strict";

  // -----------------------------------------
  // 1. DOM ELEMENTS
  // -----------------------------------------

  const lessonForm = document.getElementById("lessonForm");
  const textbookText = document.getElementById("textbookText");
  const languageSelect = document.getElementById("language");

  const simplifyButton = document.getElementById("simplifyButton");
  const buttonText = document.getElementById("buttonText");
  const buttonSpinner = document.getElementById("buttonSpinner");
  const buttonArrow = document.getElementById("buttonArrow");

  const characterCount = document.getElementById("characterCount");
  const statusMessage = document.getElementById("statusMessage");

  const resultsSection = document.getElementById("resultsSection");
  const breakdownList = document.getElementById("breakdownList");
  const analogyText = document.getElementById("analogyText");
  const glossaryList = document.getElementById("glossaryList");
  const quizList = document.getElementById("quizList");

  const listenButton = document.getElementById("listenButton");
  const copyButton = document.getElementById("copyButton");

  const recentList = document.getElementById("recentList");

  // -----------------------------------------
  // 2. SAMPLE TEXTBOOK PARAGRAPHS
  // Each sample contains exactly 4 sentences.
  // -----------------------------------------

  const samples = {
    biology: `Osmosis is the spontaneous movement of solvent molecules across a selectively permeable membrane from a region of lower solute concentration to a region of higher solute concentration. This movement occurs until equilibrium is established or the difference in water potential is balanced by opposing forces. The selectively permeable membrane allows certain molecules, particularly water, to pass through while restricting the movement of many dissolved substances. Osmosis plays a fundamental role in maintaining cellular turgidity, regulating water balance, and facilitating the absorption of water by plant roots.`,

    physics: `Electric potential difference, commonly referred to as voltage, is defined as the work done per unit charge in moving a positive test charge between two points in an electric field. It represents the electrical potential energy difference between the two locations and determines the energy available to drive electric current through a conductor. Voltage is measured in volts, where one volt corresponds to one joule of energy transferred per coulomb of charge. A potential difference is maintained by sources such as batteries and generators, enabling the continuous movement of electric charges in a closed circuit.`,

    economics: `Inflation refers to a sustained increase in the general price level of goods and services within an economy over a period of time, resulting in a decline in the purchasing power of money. It is commonly measured through indices such as the Consumer Price Index, which tracks changes in the prices of a representative basket of household goods and services. Inflation may arise from demand-pull factors, where aggregate demand exceeds productive capacity, or cost-push factors, where rising production costs are transferred to consumers through higher prices. Moderate inflation is often associated with economic growth, whereas excessive inflation can create uncertainty, reduce savings, and disproportionately affect households with fixed incomes.`
  };

  // -----------------------------------------
  // 3. LOCAL STORAGE SETTINGS
  // -----------------------------------------

  const STORAGE_KEY = "saralpadhRecentLessons";
  const MAX_RECENT_LESSONS = 5;

  let recentLessons = loadRecentLessons();
  let currentLesson = null;

  // -----------------------------------------
  // 4. HELPER FUNCTIONS
  // -----------------------------------------

  function setStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.classList.toggle("error", type === "error");
  }

  function updateCharacterCount() {
    const count = textbookText.value.length;
    characterCount.textContent = `${count.toLocaleString()} / 12,000`;
  }

  function setLoading(isLoading) {
    simplifyButton.disabled = isLoading;
    textbookText.disabled = isLoading;
    languageSelect.disabled = isLoading;

    buttonText.textContent = isLoading
      ? "Simplifying your lesson..."
      : "Simplify Lesson";

    buttonSpinner.hidden = !isLoading;
    buttonArrow.hidden = isLoading;
  }

  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined) {
      element.textContent = String(text);
    }

    return element;
  }

  // -----------------------------------------
  // 5. SAMPLE BUTTONS
  // -----------------------------------------

  document.querySelectorAll("[data-sample]").forEach((button) => {
    button.addEventListener("click", () => {
      const sampleName = button.dataset.sample;

      if (!Object.prototype.hasOwnProperty.call(samples, sampleName)) {
        return;
      }

      textbookText.value = samples[sampleName];

      updateCharacterCount();
      setStatus("Sample paragraph added. Choose a language and simplify it.");

      textbookText.focus();
    });
  });

  textbookText.addEventListener("input", updateCharacterCount);

  // -----------------------------------------
  // 6. VALIDATE GEMINI RESPONSE
  // -----------------------------------------

  function validateLessonResult(data) {
    if (!data || typeof data !== "object") {
      throw new Error("The AI returned an invalid response.");
    }

    if (
      !Array.isArray(data.breakdown) ||
      data.breakdown.length < 3 ||
      data.breakdown.length > 4 ||
      !data.breakdown.every(
        (item) => typeof item === "string" && item.trim()
      )
    ) {
      throw new Error("The concept breakdown could not be generated correctly. Please try again.");
    }

    if (typeof data.analogy !== "string" || !data.analogy.trim()) {
      throw new Error("The everyday analogy is missing. Please try again.");
    }

    if (
      !Array.isArray(data.glossary) ||
      data.glossary.length !== 3 ||
      !data.glossary.every(
        (item) =>
          item &&
          typeof item.word === "string" &&
          item.word.trim() &&
          typeof item.meaning === "string" &&
          item.meaning.trim()
      )
    ) {
      throw new Error("The glossary could not be generated correctly. Please try again.");
    }

    if (
      !Array.isArray(data.quiz) ||
      data.quiz.length !== 3 ||
      !data.quiz.every(
        (item) =>
          item &&
          typeof item.question === "string" &&
          item.question.trim() &&
          typeof item.answer === "string" &&
          item.answer.trim()
      )
    ) {
      throw new Error("The quiz could not be generated correctly. Please try again.");
    }

    return {
      breakdown: data.breakdown.map((item) => item.trim()),
      analogy: data.analogy.trim(),

      glossary: data.glossary.map((item) => ({
        word: item.word.trim(),
        meaning: item.meaning.trim()
      })),

      quiz: data.quiz.map((item) => ({
        question: item.question.trim(),
        answer: item.answer.trim()
      }))
    };
  }

  // -----------------------------------------
  // 7. SUBMIT TEXT TO VERCEL API
  // -----------------------------------------

  lessonForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const text = textbookText.value.trim();
    const language = languageSelect.value;

    if (text.length < 20) {
      setStatus(
        "Please enter at least 20 characters so SaralPadh can understand the topic.",
        "error"
      );

      textbookText.focus();
      return;
    }

    if (text.length > 12000) {
      setStatus("Your paragraph is too long. Please keep it under 12,000 characters.", "error");
      return;
    }

    setLoading(true);
    setStatus("Your lesson is being prepared. This may take a few seconds.");

    try {
      const response = await fetch("/api/simplify", {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify({
          text: text,
          language: language
        })
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          data && typeof data.error === "string"
            ? data.error
            : "Something went wrong while simplifying your lesson.";

        throw new Error(message);
      }

      if (!data) {
        throw new Error("The server returned an empty response. Please try again.");
      }

      const lessonResult = validateLessonResult(data);

      currentLesson = {
        text: text,
        language: language,
        ...lessonResult,
        createdAt: Date.now()
      };

      renderLesson(currentLesson);

      saveRecentLesson(currentLesson);

      setStatus("Your lesson is ready! Happy learning.");

      // Bring the generated lesson into view.
      resultsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      document.getElementById("resultsHeading").focus({
        preventScroll: true
      });

    } catch (error) {
      console.error("SaralPadh error:", error);

      setStatus(
        error.message || "Unable to simplify your paragraph. Please try again.",
        "error"
      );

    } finally {
      setLoading(false);
    }
  });

  // -----------------------------------------
  // 8. DISPLAY SIMPLIFIED LESSON
  // -----------------------------------------

  function renderLesson(lesson) {
    // Show the results section.
    resultsSection.hidden = false;

    // Clear previous results.
    breakdownList.replaceChildren();
    glossaryList.replaceChildren();
    quizList.replaceChildren();

    analogyText.textContent = lesson.analogy;

    // A. Concept Breakdown
    lesson.breakdown.forEach((point) => {
      const listItem = createElement("li", "", point);
      breakdownList.appendChild(listItem);
    });

    // B. Difficult Words
    lesson.glossary.forEach((item) => {
      const glossaryItem = createElement("div", "glossary-item");

      const word = createElement("dt", "", item.word);
      const meaning = createElement("dd", "", item.meaning);

      glossaryItem.append(word, meaning);
      glossaryList.appendChild(glossaryItem);
    });

    // C. Quiz
    lesson.quiz.forEach((item, index) => {
      const quizItem = createElement("article", "quiz-item");

      const question = createElement("p", "quiz-question");
      const number = createElement(
        "span",
        "quiz-number",
        `Q${index + 1}.`
      );

      question.append(
        number,
        document.createTextNode(` ${item.question}`)
      );

      const answerButton = createElement(
        "button",
        "answer-button",
        "Show Answer"
      );

      answerButton.type = "button";
      answerButton.setAttribute("aria-expanded", "false");

      const answer = createElement(
        "p",
        "quiz-answer",
        item.answer
      );

      answer.id = `quiz-answer-${index}`;
      answer.hidden = true;

      answerButton.setAttribute("aria-controls", answer.id);

      answerButton.addEventListener("click", () => {
        const isHidden = answer.hidden;

        answer.hidden = !isHidden;

        answerButton.textContent = isHidden
          ? "Hide Answer"
          : "Show Answer";

        answerButton.setAttribute(
          "aria-expanded",
          String(isHidden)
        );
      });

      quizItem.append(question, answerButton, answer);
      quizList.appendChild(quizItem);
    });
  }

  // -----------------------------------------
  // 9. TEXT FOR READ ALOUD
  // -----------------------------------------

  function getSpeechText(lesson) {
    const parts = [
      "Concept Breakdown.",
      ...lesson.breakdown,

      "Everyday Life Analogy.",
      lesson.analogy,

      "Difficult Words."
    ];

    lesson.glossary.forEach((item) => {
      parts.push(`${item.word}. ${item.meaning}`);
    });

    parts.push("Quick Quiz.");

    lesson.quiz.forEach((item, index) => {
      parts.push(`Question ${index + 1}. ${item.question}`);
    });

    return parts.join(". ");
  }

  // -----------------------------------------
  // 10. WEB SPEECH API — READ ALOUD
  // -----------------------------------------

  let currentUtterance = null;

  function resetListenButton() {
    listenButton.textContent = "🔊 Listen (Read Aloud)";
    currentUtterance = null;
  }

  if (
    !("speechSynthesis" in window) ||
    !("SpeechSynthesisUtterance" in window)
  ) {
    listenButton.disabled = true;
    listenButton.title = "Read Aloud is not supported in this browser.";
  }

  listenButton.addEventListener("click", () => {
    if (!currentLesson) {
      setStatus("Simplify a lesson before using Read Aloud.", "error");
      return;
    }

    if (
      !("speechSynthesis" in window) ||
      !("SpeechSynthesisUtterance" in window)
    ) {
      setStatus("Your browser does not support Read Aloud.", "error");
      return;
    }

    // If speech is already playing, stop it.
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      resetListenButton();
      return;
    }

    const speechText = getSpeechText(currentLesson);
    const utterance = new SpeechSynthesisUtterance(speechText);

    const languageSettings = {
      "Simple English": "en-IN",
      Hinglish: "hi-IN",
      Hindi: "hi-IN"
    };

    utterance.lang =
      languageSettings[currentLesson.language] || "en-IN";

    utterance.rate = 0.93;
    utterance.pitch = 1;

    utterance.onstart = () => {
      listenButton.textContent = "⏹ Stop Listening";
      setStatus("Reading your lesson aloud...");
    };

    utterance.onend = () => {
      resetListenButton();
      setStatus("Read Aloud finished.");
    };

    utterance.onerror = (event) => {
      resetListenButton();

      if (
        event.error !== "canceled" &&
        event.error !== "interrupted"
      ) {
        setStatus("Read Aloud could not be completed.", "error");
      }
    };

    currentUtterance = utterance;

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  });

  // Stop speech when the page is closed or refreshed.
  window.addEventListener("pagehide", () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  });

  // -----------------------------------------
  // 11. COPY SUMMARY TO CLIPBOARD
  // -----------------------------------------

  function getCopyText(lesson) {
    let summary = "SARALPAD — SIMPLIFIED LESSON\n\n";

    summary += "CONCEPT BREAKDOWN\n";

    lesson.breakdown.forEach((point, index) => {
      summary += `${index + 1}. ${point}\n`;
    });

    summary += "\nEVERYDAY LIFE ANALOGY\n";
    summary += `${lesson.analogy}\n`;

    summary += "\nDIFFICULT WORDS\n";

    lesson.glossary.forEach((item) => {
      summary += `${item.word}: ${item.meaning}\n`;
    });

    summary += "\nQUICK QUIZ\n";

    lesson.quiz.forEach((item, index) => {
      summary += `Q${index + 1}. ${item.question}\n`;
      summary += `Answer: ${item.answer}\n\n`;
    });

    summary += "\nCreated with SaralPadh.";

    return summary;
  }

  async function copyToClipboard(text) {
    // Modern clipboard API.
    if (
      navigator.clipboard &&
      window.isSecureContext
    ) {
      await navigator.clipboard.writeText(text);
      return;
    }

    // Fallback for older browsers.
    const temporaryTextarea = document.createElement("textarea");

    temporaryTextarea.value = text;
    temporaryTextarea.setAttribute("readonly", "");
    temporaryTextarea.style.position = "fixed";
    temporaryTextarea.style.opacity = "0";
    temporaryTextarea.style.pointerEvents = "none";

    document.body.appendChild(temporaryTextarea);

    temporaryTextarea.select();

    const copied = document.execCommand("copy");

    temporaryTextarea.remove();

    if (!copied) {
      throw new Error("Clipboard access is unavailable in this browser.");
    }
  }

  copyButton.addEventListener("click", async () => {
    if (!currentLesson) {
      setStatus("There is no lesson to copy yet.", "error");
      return;
    }

    try {
      const summary = getCopyText(currentLesson);

      await copyToClipboard(summary);

      setStatus("Lesson copied successfully!");

    } catch (error) {
      console.error("Clipboard error:", error);

      setStatus(
        "Unable to copy automatically. Please use your browser's copy options.",
        "error"
      );
    }
  });

  // -----------------------------------------
  // 12. LOCAL STORAGE — LOAD RECENT LESSONS
  // -----------------------------------------

  function isValidSavedLesson(lesson) {
    const languages = [
      "Simple English",
      "Hinglish",
      "Hindi"
    ];

    return Boolean(
      lesson &&
      typeof lesson.text === "string" &&
      languages.includes(lesson.language) &&
      Array.isArray(lesson.breakdown) &&
      lesson.breakdown.length >= 3 &&
      lesson.breakdown.length <= 4 &&
      lesson.breakdown.every((item) => typeof item === "string") &&
      typeof lesson.analogy === "string" &&
      Array.isArray(lesson.glossary) &&
      lesson.glossary.length === 3 &&
      lesson.glossary.every(
        (item) =>
          item &&
          typeof item.word === "string" &&
          typeof item.meaning === "string"
      ) &&
      Array.isArray(lesson.quiz) &&
      lesson.quiz.length === 3 &&
      lesson.quiz.every(
        (item) =>
          item &&
          typeof item.question === "string" &&
          typeof item.answer === "string"
      ) &&
      Number.isFinite(lesson.createdAt)
    );
  }

  function loadRecentLessons() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);

      if (!stored) {
        return [];
      }

      const lessons = JSON.parse(stored);

      if (!Array.isArray(lessons)) {
        return [];
      }

      return lessons
        .filter(isValidSavedLesson)
        .slice(0, MAX_RECENT_LESSONS);

    } catch (error) {
      console.error("Unable to load saved lessons:", error);
      return [];
    }
  }

  // -----------------------------------------
  // 13. SAVE RECENT LESSONS
  // -----------------------------------------

  function saveRecentLesson(lesson) {
    try {
      recentLessons = [
        lesson,
        ...recentLessons.filter(
          (item) =>
            !(
              item.text === lesson.text &&
              item.language === lesson.language
            )
        )
      ].slice(0, MAX_RECENT_LESSONS);

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(recentLessons)
      );

      renderRecentLessons();

    } catch (error) {
      console.error("Unable to save lesson:", error);

      setStatus(
        "Lesson simplified, but browser storage is unavailable.",
        "error"
      );
    }
  }

  // -----------------------------------------
  // 14. DISPLAY RECENT LESSONS
  // -----------------------------------------

  function renderRecentLessons() {
    recentList.replaceChildren();

    if (recentLessons.length === 0) {
      const emptyMessage = createElement(
        "p",
        "empty-recent",
        "Your simplified lessons will appear here."
      );

      recentList.appendChild(emptyMessage);
      return;
    }

    recentLessons.forEach((lesson) => {
      const recentItem = createElement("div", "recent-item");
      const recentInfo = createElement("div", "recent-info");

      // Use plain text to avoid HTML injection.
      const titleText = lesson.text
        .replace(/\s+/g, " ")
        .trim();

      const displayTitle =
        titleText.length > 85
          ? `${titleText.substring(0, 85)}...`
          : titleText;

      const title = createElement(
        "p",
        "recent-title",
        displayTitle
      );

      const date = new Date(lesson.createdAt);

      let formattedDate = "Previously saved";

      if (!Number.isNaN(date.getTime())) {
        formattedDate = new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short"
        }).format(date);
      }

      const meta = createElement(
        "p",
        "recent-meta",
        `${lesson.language} · ${formattedDate}`
      );

      recentInfo.append(title, meta);

      const loadButton = createElement(
        "button",
        "recent-load-button",
        "Open Lesson →"
      );

      loadButton.type = "button";

      loadButton.addEventListener("click", () => {
        openSavedLesson(lesson);
      });

      recentItem.append(recentInfo, loadButton);
      recentList.appendChild(recentItem);
    });
  }

  // -----------------------------------------
  // 15. OPEN A PREVIOUSLY SAVED LESSON
  // -----------------------------------------

  function openSavedLesson(lesson) {
    currentLesson = lesson;

    textbookText.value = lesson.text;
    languageSelect.value = lesson.language;

    updateCharacterCount();
    renderLesson(lesson);

    setStatus("Your previously saved lesson has been opened.");

    resultsSection.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    document.getElementById("resultsHeading").focus({
      preventScroll: true
    });
  }

  // -----------------------------------------
  // 16. INITIALISE APP
  // -----------------------------------------

  function initialiseApp() {
    updateCharacterCount();
    renderRecentLessons();

    console.log("SaralPadh is ready!");
  }

  initialiseApp();

})();