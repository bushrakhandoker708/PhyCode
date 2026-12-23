# PhyCode: Physics Meets DSA 🚀

**Start here** · [Orbit lab, demo and setup](PRE-EVENT.md) · Open public/gravity.html directly for an offline exercise.

![PhyCode Banner](https://github.com/bushrakhandoker708/PhyCode/blob/master/public/Phycode.png) 

[![GitHub stars](https://img.shields.io/github/stars/bushrakhandoker708/PhyCode?style=social)](https://github.com/bushrakhandoker708/PhyCode/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/bushrakhandoker708/PhyCode?style=social)](https://github.com/bushrakhandoker708/PhyCode/network)
[![GitHub issues](https://img.shields.io/github/issues/bushrakhandoker708/PhyCode)](https://github.com/bushrakhandoker708/PhyCode/issues)
[![Twitter](https://img.shields.io/twitter/url?style=social&url=https%3A%2F%2Fgithub.com%2Fbushrakhandoker708%2FPhyCode)](https://twitter.com/intent/tweet?text=Check%20out%20PhyCode:%20A%20LeetCode-style%20platform%20blending%20Physics%20with%20DSA!&url=https%3A%2F%2Fgithub.com%2Fbushrakhandoker708%2FPhyCode)

## 🌟 What is PhyCode?

PhyCode is an innovative LeetCode-style platform that fuses **Physics concepts** with **Data Structures and Algorithms (DSA)** problem-solving. Whether you're a student, developer, or physics enthusiast, PhyCode helps you:

- **Build Logic**: Sharpen your problem-solving skills by applying physics principles to coding challenges.
- **Code Forces**: Tackle problems inspired by real-world physics simulations, forces, and dynamics.
- **Simulate Reality**: Use code to model gravity and orbits.

Perfect for preparing for coding interviews, learning physics through code, or just having fun with interdisciplinary challenges!

## 🔥 Why PhyCode? (Features)

- **Missions**: Escape from Earth teaches binary search through physics. Students launch rockets, find the escape speed by halving the gap by hand, write `minimum_escape_velocity` in Python, watch their own run beside the rocket flights, and then solve a new planet with air alone. Open `/mission/escape-from-earth`.
- **Guided Gravity Lab**: predict what an orbit will do, write `gravity(r)` in Python, and compare it with a reference. It works offline and needs no account.
- **DSA lessons**: a topic roadmap, five built-in lessons, and articles stored in Firebase.
- **Coding workspace**: C++ problems run through Judge0, with saved progress. This needs Firebase and Judge0 keys.

## 🛠️ Installation

Get started in minutes!

1. Clone the repository:
   ```
   git clone https://github.com/bushrakhandoker708/PhyCode.git
   ```
2. Navigate to the project directory:
   ```
   cd PhyCode
   ```
3. Install dependencies:
   ```
   npm ci
   ```
4. Copy `.env.example` to `.env.local` and fill it in. Without it the Gravity Lab and the local lessons still work, and the other pages say what is missing.
5. Start the app, then open http://localhost:3000. Restart it after any change to `.env.local`.
   ```
   npm run dev
   ```

### Tests

`npm run test:app` runs 80 checks on a production build. It uses the Firebase emulator and a stand-in for Judge0, so it touches no live data and costs nothing. It needs Java, the Firebase CLI and Playwright for Python. `BROWSER=firefox` or `BROWSER=webkit` picks another browser.

Faster checks without a browser: `npm run test:mission` (the mission's physics, checker and Python runner), `npm run test:learn`, `npm run test:talk` (Phi's conversations), `npm run test:gravity` and `npm run test:limits`. The two frozen benchmarks run with `node docs/pre-event-evidence/boundary-200/run.cjs` and `node docs/evidence-2026-12-23/boundary-new/run.cjs`.

`firestore.rules` holds the database rules. They were published by hand on 19 December 2026. Nothing deploys them automatically.

### How the checking works
- **Student Python runs in the browser**, in a web worker with Skulpt, never on the server. In missions it may only use numbers, names, arithmetic, `if`, `while`, `for`, `def` and `return`, and it is stopped after a fixed number of steps.
- **Every `escapes(v)` call is a real simulation** (`src/mission/physics.js`): energy for planets without air, and a step-by-step climb with drag for the planet with air. The checker (`src/mission/escape.ts`) compares the student's answer with the true threshold, counts the simulations against the halving limit, and names the most likely slip (a bug in the code, a numerical slip, or a slow search) with the evidence from the run.
- **The Gravity Lab** samples `gravity(r)` across the range and also tests the edges written in the code, including edges written as arithmetic such as `201/100`.

### Phi, the helper
In missions, Phi can read what the student says they were thinking and choose one teaching step from a fixed list. With a local model (Gemma through Ollama) it writes the reply; the numbers always come from the run, and replies with code or invented numbers are thrown away. Without a model it uses written steps and says so.
Phi works without any AI model: written explanations, a search over this project's own texts, and calculators. How it works, how to connect an AI model (Anthropic, OpenAI, Gemini, or free with Ollama), and its limits: [docs/PHI.md](docs/PHI.md).

## 🚀 Usage

1. **Escape from Earth**: open `/mission/escape-from-earth`, or Challenges in the menu. No sign-in needed.
1. **Gravity Lab**: open `/gravity.html`. No sign-in needed.
2. **Lessons**: open `/dsa`.
3. **Problems**: sign in, open a problem, then use Run or Submit. C++ is the only language here.

## 📊 Tech Stack

- **Frontend**: Next.js / TailwindCSS / PostCSS
- **Backend**: Firebase
- **Database**: Firebase


## 🤝 Contributing

We love contributions! Help us grow PhyCode:

1. Fork the repo.
2. Create a new branch: `git checkout -b feature/your-feature`.
3. Commit your changes: `git commit -m 'Add some feature'`.
4. Push to the branch: `git push origin feature/your-feature`.
5. Open a Pull Request.

## 📝 License

No licence file has been added yet, so no licence is granted. The owner will choose one.

## 👋 Get Involved

- Star ⭐ the repo if you like it!
- Follow me on GitHub: [@bushrakhandoker708](https://github.com/bushrakhandoker708)
- Tweet about it: #PhyCode #PhysicsCoding #DSA
- Join the discussion in [Issues](https://github.com/bushrakhandoker708/PhyCode/issues)

Let's bridge the gap between Physics and Programming! 🌌💻

---

*Built with ❤️ by Bushra Khandoker. Inspired by the laws of the universe.*
