# SaralPadh

**Turn confusing English textbook paragraphs into clear, everyday lessons.**

**Live Demo:** [YOUR-VERCEL-LINK]

---

## The Learner & The Barrier
Many first-generation college and school students in India transition from regional-medium schools (like Hindi medium) to dense English-medium textbooks. They understand the core ideas, but heavy academic jargon slows them down and forces them to juggle translators and long videos just to get through one page.

**SaralPadh** removes that language barrier with a lightweight, login-free web tool that breaks down complex English paragraphs into **Simple English, Hinglish, or Hindi** in seconds.

## Before & After
| Before (Current Friction) | After (With SaralPadh) |
| :--- | :--- |
| Student reads a 4-sentence textbook paragraph packed with jargon. | Student pastes the paragraph (or taps a one-click sample) and chooses **Hinglish**. |
| Spends 30+ minutes translating individual words and still misses the core concept. | Gets a 3-bullet simple breakdown, an everyday Indian analogy, 3 key word meanings, and a 3-question self-check in seconds. |

## Key Features
- **Zero Login Wall:** Opens straight into the learning tool—no accounts, no friction.
- **One-Click Samples:** Built-in Biology, Physics, and Economics textbook samples so anyone can test it immediately.
- **3 Language Modes:** Simple English, Hinglish (everyday mix), and Hindi.
- **Audio Support:** Built-in "Listen (Read Aloud)" button using the browser's Web Speech API.
- **Offline-Friendly History:** Saves the last 5 simplified lessons locally in the browser (`localStorage`) without needing a database.

## Setup & Deployment
This project uses plain HTML, CSS, vanilla JavaScript, and a single Vercel serverless function—no heavy frameworks or build steps required.

1. Fork or clone this repository.
2. Get a free API key from [Google AI Studio](https://aistudio.google.com/).
3. Import the repository into [Vercel](https://vercel.com/).
4. Add an Environment Variable named `GEMINI_API_KEY` with your Google AI Studio key.
5. Click **Deploy**.

## Current Limitations & What's Next
- **Text-only input:** Currently requires pasting text; students cannot yet upload photos of printed textbook pages or handwritten notes.
- **Browser voice quality:** The "Read Aloud" feature relies on the device's built-in speech voices, which vary across phones and browsers.
- **Next step:** Add camera/image upload (OCR) so students can snap a photo of a textbook page directly.

## Transparent Credits
- **AI Model:** Powered by the Google Gemini API (Free Tier).
- **Development Assistance:** Code structure and files were generated with AI assistance (ChatGPT and Gemini) and assembled, tested, and deployed by me as a non-coder builder.
- **Hosting & Version Control:** GitHub and Vercel.
- **Pre-existing work:** None—built fresh for this hackathon.
