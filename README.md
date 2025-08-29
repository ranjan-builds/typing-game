# NebulaType

NebulaType is a modern, minimalistic typing game built with vanilla JavaScript and Tailwind CSS. It features real-time stats, achievements, and AI-powered prompt generation using the Gemini API.

## Features

- **Typing Test:** Practice your typing speed and accuracy with randomly generated quotes.
- **AI Prompt Generator:** Generate custom typing prompts on any topic using Gemini (Google AI) API.
- **Real-Time Stats:** Track your WPM, accuracy, errors, and time as you type.
- **Achievements:** Unlock badges for speed, accuracy, and flawless typing.
- **Motivational Feedback:** Get personalized, motivational messages after each test.
- **Dark Mode:** Seamless light/dark theme support.
- **Responsive Design:** Works great on desktop and mobile.

## Getting Started

1. **Clone the repository:**
   ```sh
   git clone https://github.com/your-username/nebula-type.git
   cd nebula-type
   ```

2. **Open `index.html` in your browser.**

No build step required!

## Custom AI Integration

To enable AI prompt generation, you need a Gemini API key:

- Open [`script.js`](script.js)
- Set your API key in the `apiKey` variable at the top of the file:
  ```js
  const apiKey = "YOUR_GEMINI_API_KEY";
  ```

If no API key is provided, only the random quote feature will work.

## Credits

- UI: [Tailwind CSS](https://tailwindcss.com/)
- Icons: [Font Awesome](https://fontawesome.com/)
- Quotes API: [DummyJSON](https://dummyjson.com/docs/quotes)
- AI: [Gemini API](https://ai.google.dev/)

---

Made for typing enthusiasts by [Ranjan](https://github.com/ranjan-builds)
