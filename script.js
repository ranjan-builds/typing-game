document.addEventListener("DOMContentLoaded", () => {
  // DOM Elements
  const quoteText = document.getElementById("quote-text");
  const userInput = document.getElementById("user-input");
  const quoteContainer = document.getElementById("quote-container");
  const tryAgainBtn = document.getElementById("try-again-btn");
  const resultsModal = document.getElementById("results-modal");
  const statsPanel = document.getElementById("stats-panel");
  const statsBtn = document.getElementById("stats-btn");
  const themeToggle = document.getElementById("theme-toggle");
  const themeIcon = document.getElementById("theme-icon");
  const newQuoteResultsBtn = document.getElementById("new-quote-results-btn");
  const generateAiPromptBtn = document.getElementById("generate-ai-prompt-btn");
  const aiPromptInput = document.getElementById("ai-prompt-input");
  const aiButtonText = document.getElementById("ai-button-text");
  const aiButtonSpinner = document.getElementById("ai-button-spinner");
  const quoteSpinner = document.getElementById("quote-spinner");
  const motivationalSpinner = document.getElementById("motivational-spinner");

  // Stats elements
  const wpmStat = document.getElementById("wpm-stat");
  const accuracyStat = document.getElementById("accuracy-stat");
  const errorsStat = document.getElementById("errors-stat");
  const timeStat = document.getElementById("time-stat");

  // Results elements
  const resultWpm = document.getElementById("result-wpm");
  const resultAccuracy = document.getElementById("result-accuracy");
  const resultErrors = document.getElementById("result-errors");
  const resultTime = document.getElementById("result-time");
  const motivationalMessage = document.getElementById("motivational-message");
  const achievementsList = document.getElementById("achievements-list");

  // Game state
  let quote = "";
  let startTime;
  let timerInterval;
  let errors = 0;
  let totalTypedChars = 0;
  let isPlaying = false;
  let previousInputLength = 0;

  // --- Gemini API ---
  const apiKey = ""; // Leave blank
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;

  async function callGemini(prompt, retries = 3, delay = 1000) {
    try {
      const payload = { contents: [{ parts: [{ text: prompt }] }] };
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        if (response.status === 429 && retries > 0) {
          await new Promise((res) => setTimeout(res, delay));
          return callGemini(prompt, retries - 1, delay * 2); // Exponential backoff
        }
        throw new Error(`API request failed with status ${response.status}`);
      }

      const result = await response.json();
      return result.candidates?.[0]?.content?.parts?.[0]?.text || "";
    } catch (error) {
      console.error("Gemini API call failed:", error);
      return null;
    }
  }

  // --- Theme Management ---
  function updateThemeIcon(isDark) {
    if (isDark) {
      themeIcon.classList.remove("fa-sun");
      themeIcon.classList.add("fa-moon");
    } else {
      themeIcon.classList.remove("fa-moon");
      themeIcon.classList.add("fa-sun");
    }
  }

  function setTheme(isDark) {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.theme = "dark";
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.theme = "light";
    }
    updateThemeIcon(isDark);
  }

  themeToggle.addEventListener("click", () => {
    setTheme(!document.documentElement.classList.contains("dark"));
  });

  updateThemeIcon(document.documentElement.classList.contains("dark"));

  // --- Audio Feedback ---
  let audioCtx;
  function getAudioContext() {
    if (!audioCtx) {
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      } catch (e) {
        console.error("Web Audio API not supported");
      }
    }
    return audioCtx;
  }

  function playSound(frequency, type, duration) {
    const ctx = getAudioContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    gainNode.gain.setValueAtTime(0, ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      ctx.currentTime + duration
    );
    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + duration);
  }

  function playKeySound() {
    playSound(880, "sine", 0.1);
  }
  function playErrorSound() {
    playSound(164, "sawtooth", 0.15);
  }

  // --- Game Setup ---
  async function fetchDummyQuote() {
    setQuoteLoading(true);
    try {
      const response = await fetch("https://dummyjson.com/quotes/random");
      if (!response.ok) throw new Error("Network response was not ok");
      const data = await response.json();
      quote = data.quote;
      resetGame();
    } catch (error) {
      console.error("Error fetching quote:", error);
      quoteText.textContent =
        "Failed to load quote. Click a button below to get one.";
      quote = "";
    } finally {
      setQuoteLoading(false);
    }
  }

  async function generateAIPrompt() {
    const topic = aiPromptInput.value.trim();
    if (!topic) {
      aiPromptInput.focus();
      return;
    }

    setAIGenerateLoading(true);
    setQuoteLoading(true);

    const prompt = `Write a short, interesting sentence about "${topic}" for a typing test. It should be between 100 and 250 characters. Only return the sentence itself, without any introduction or quotes around it.`;
    const generatedQuote = await callGemini(prompt);

    if (generatedQuote) {
      quote = generatedQuote;
      resetGame();
    } else {
      quoteText.textContent =
        "Could not generate a prompt on that topic. Try another!";
      quote = "";
    }

    setQuoteLoading(false);
    setAIGenerateLoading(false);
  }

  function setAIGenerateLoading(isLoading) {
    generateAiPromptBtn.disabled = isLoading;
    aiButtonText.classList.toggle("hidden", isLoading);
    aiButtonSpinner.classList.toggle("hidden", !isLoading);
  }

  function setQuoteLoading(isLoading) {
    quoteSpinner.classList.toggle("hidden", !isLoading);
    quoteText.classList.toggle("hidden", isLoading);
  }

  function resetGame() {
    userInput.value = "";
    isPlaying = false;
    errors = 0;
    totalTypedChars = 0;
    previousInputLength = 0;
    if (timerInterval) clearInterval(timerInterval);
    wpmStat.textContent = "0";
    accuracyStat.textContent = "100%";
    errorsStat.textContent = "0";
    timeStat.textContent = "0s";
    displayQuote();
  }

  function displayQuote() {
    quoteText.innerHTML = "";
    if (!quote) return;
    quote.split("").forEach((char) => {
      const span = document.createElement("span");
      span.textContent = char;
      quoteText.appendChild(span);
    });
    quoteText.firstChild?.classList.add(
      "bg-blue-200",
      "dark:bg-blue-800",
      "rounded"
    );
  }

  function startGame() {
    if (isPlaying || !quote) return;
    isPlaying = true;
    startTime = new Date();
    timerInterval = setInterval(updateStats, 100);
    userInput.focus();
  }

  // --- Core Game Logic ---
  function handleInput() {
    if (!isPlaying && quote) startGame();
    if (!quote || !isPlaying) return;

    const typedText = userInput.value;
    const currentInputLength = typedText.length;

    if (currentInputLength > previousInputLength) {
      const lastTypedIndex = currentInputLength - 1;
      const typedChar = typedText[lastTypedIndex];
      const quoteChar = quote[lastTypedIndex];
      if (typedChar === quoteChar) playKeySound();
      else playErrorSound();
    }
    previousInputLength = currentInputLength;
    totalTypedChars++;

    const charSpans = quoteText.querySelectorAll("span");
    charSpans.forEach((span) => (span.className = "dark:text-gray-400"));

    let currentErrors = 0;
    typedText.split("").forEach((typedChar, index) => {
      const quoteChar = quote[index];
      const charSpan = charSpans[index];
      if (typedChar === quoteChar) {
        charSpan.className = "text-green-600 dark:text-green-400";
      } else {
        charSpan.className =
          "text-red-500 bg-red-100 dark:bg-red-900/50 dark:text-red-400 rounded";
        currentErrors++;
      }
    });
    errors = currentErrors;

    if (typedText.length < quote.length) {
      charSpans[typedText.length].className =
        "bg-blue-200 dark:bg-blue-800 rounded";
    }

    if (typedText.length === quote.length) endGame();
  }

  function updateStats() {
    if (!isPlaying) return;
    const elapsedTime = (new Date() - startTime) / 1000;
    const typedLength = userInput.value.length;
    const correctChars = typedLength - errors;
    const words = correctChars / 5;
    const minutes = elapsedTime / 60;
    const wpm = minutes > 0 ? Math.round(words / minutes) : 0;
    const accuracy =
      totalTypedChars > 0
        ? Math.max(
            0,
            Math.round(((totalTypedChars - errors) / totalTypedChars) * 100)
          )
        : 100;
    wpmStat.textContent = wpm;
    accuracyStat.textContent = `${accuracy}%`;
    errorsStat.textContent = errors;
    timeStat.textContent = `${Math.round(elapsedTime)}s`;
  }

  function endGame() {
    isPlaying = false;
    clearInterval(timerInterval);
    updateStats(); // Final update
    const finalWPM = parseInt(wpmStat.textContent);
    const finalAccuracy = parseInt(accuracyStat.textContent);
    resultWpm.textContent = wpmStat.textContent;
    resultAccuracy.textContent = accuracyStat.textContent;
    resultErrors.textContent = errorsStat.textContent;
    resultTime.textContent = timeStat.textContent;

    getMotivationalMessage(finalWPM, finalAccuracy, errors);
    checkAchievements(finalWPM, finalAccuracy, errors);
    resultsModal.classList.remove("hidden");
  }

  // --- Event Listeners ---
  statsBtn.addEventListener("click", () =>
    statsPanel.classList.toggle("hidden")
  );
  document.addEventListener("keydown", (e) => {
    if (document.activeElement !== aiPromptInput) {
      userInput.focus();
      if (!isPlaying && quote && e.key.length === 1) startGame();
    }
  });
  userInput.addEventListener("input", handleInput);
  quoteContainer.addEventListener("click", () => {
    getAudioContext();
    if (quote) userInput.focus();
    else fetchDummyQuote();
  });
  tryAgainBtn.addEventListener("click", () => {
    resultsModal.classList.add("hidden");
    resetGame();
  });
  newQuoteResultsBtn.addEventListener("click", () => {
    resultsModal.classList.add("hidden");
    fetchDummyQuote();
  });
  generateAiPromptBtn.addEventListener("click", generateAIPrompt);
  aiPromptInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") generateAIPrompt();
  });

  // --- Post-Game Content ---
  async function getMotivationalMessage(wpm, accuracy, errorCount) {
    motivationalMessage.classList.add("hidden");
    motivationalSpinner.classList.remove("hidden");

    const prompt = `You are a friendly and encouraging typing coach. A user just finished a typing test with ${wpm} WPM, ${accuracy}% accuracy, and ${errorCount} errors. Write a short, personalized, and motivational message (1-2 sentences) for them. If their accuracy is low (under 95%), gently suggest focusing on precision. If their speed is low (under 40 WPM), encourage practice. If they did well, praise them. Be creative!`;

    const message = await callGemini(prompt);

    if (message) {
      motivationalMessage.textContent = message;
    } else {
      // Fallback to static messages if API fails
      let staticMessage;
      if (wpm >= 80)
        staticMessage = "Lightning speed! You're a typing wizard! ⚡";
      else if (wpm >= 60)
        staticMessage = "Excellent work! You're a true speedster!";
      else if (wpm >= 40)
        staticMessage = "Great job! Keep practicing to get even faster!";
      else staticMessage = "Good start! Regular practice makes perfect!";
      if (accuracy === 100) staticMessage += " Flawless accuracy!";
      motivationalMessage.textContent = staticMessage;
    }

    motivationalSpinner.classList.add("hidden");
    motivationalMessage.classList.remove("hidden");
  }

  function checkAchievements(wpm, accuracy, errorCount) {
    const achievementsUnlocked = [];
    achievementsList.innerHTML = "";
    if (wpm >= 100)
      achievementsUnlocked.push({ name: "Speed Demon", icon: "fa-bolt" });
    else if (wpm >= 80)
      achievementsUnlocked.push({
        name: "Fast Typer",
        icon: "fa-rocket",
      });
    else if (wpm >= 50)
      achievementsUnlocked.push({
        name: "Quick Fingers",
        icon: "fa-fighter-jet",
      });
    if (accuracy === 100)
      achievementsUnlocked.push({
        name: "Perfectionist",
        icon: "fa-star",
      });
    else if (accuracy >= 98)
      achievementsUnlocked.push({
        name: "Precision",
        icon: "fa-bullseye",
      });
    if (errorCount === 0)
      achievementsUnlocked.push({
        name: "Flawless",
        icon: "fa-check-circle",
      });

    achievementsUnlocked.forEach((ach, index) => {
      const el = document.createElement("div");
      el.className =
        "animate-pop-in bg-gray-100 dark:bg-gray-700 text-blue-500 rounded-full px-3 py-1 text-xs flex items-center space-x-2";
      el.style.animationDelay = `${index * 0.15}s`;
      el.innerHTML = `<i class="fas ${ach.icon}"></i><span>${ach.name}</span>`;
      achievementsList.appendChild(el);
    });
  }

  // Initial Load
  fetchDummyQuote();
});
