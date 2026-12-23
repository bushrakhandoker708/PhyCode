# PhyCode: Physics Meets DSA 🚀

**Start here** · [Orbit lab, demo and setup](PRE-EVENT.md) · Open public/gravity.html directly for an offline exercise.

![PhyCode Banner](https://github.com/Bushraabir/PhyCode/blob/master/public/Phycode.png) 

[![GitHub stars](https://img.shields.io/github/stars/Bushraabir/PhyCode?style=social)](https://github.com/Bushraabir/PhyCode/stargazers)
[![GitHub forks](https://img.shields.io/github/forks/Bushraabir/PhyCode?style=social)](https://github.com/Bushraabir/PhyCode/network)
[![GitHub issues](https://img.shields.io/github/issues/Bushraabir/PhyCode)](https://github.com/Bushraabir/PhyCode/issues)
[![License](https://img.shields.io/github/license/Bushraabir/PhyCode)](https://github.com/Bushraabir/PhyCode/blob/main/LICENSE)
[![Twitter](https://img.shields.io/twitter/url?style=social&url=https%3A%2F%2Fgithub.com%2FBushraabir%2FPhyCode)](https://twitter.com/intent/tweet?text=Check%20out%20PhyCode:%20A%20LeetCode-style%20platform%20blending%20Physics%20with%20DSA!&url=https%3A%2F%2Fgithub.com%2FBushraabir%2FPhyCode)

## 🌟 What is PhyCode?

PhyCode is an innovative LeetCode-style platform that fuses **Physics concepts** with **Data Structures and Algorithms (DSA)** problem-solving. Whether you're a student, developer, or physics enthusiast, PhyCode helps you:

- **Build Logic**: Sharpen your problem-solving skills by applying physics principles to coding challenges.
- **Code Forces**: Tackle problems inspired by real-world physics simulations, forces, and dynamics.
- **Simulate Reality**: Use code to model gravity and orbits.

Perfect for preparing for coding interviews, learning physics through code, or just having fun with interdisciplinary challenges!

## 🔥 Why PhyCode? (Features)

- **Guided Gravity Lab**: predict what an orbit will do, write `gravity(r)` in Python, and compare it with a reference. It works offline and needs no account.
- **DSA lessons**: a topic roadmap, five built-in lessons, and articles stored in Firebase.
- **Coding workspace**: C++ problems run through Judge0, with saved progress. This needs Firebase and Judge0 keys.

## 🛠️ Installation

Get started in minutes!

1. Clone the repository:
   ```
   git clone https://github.com/Bushraabir/PhyCode.git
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

`npm run test:app` runs 56 checks on a production build. It uses the Firebase emulator and a stand-in for Judge0, so it touches no live data and costs nothing. It needs Java, the Firebase CLI and Playwright for Python. `BROWSER=firefox` or `BROWSER=webkit` picks another browser.

`firestore.rules` holds the database rules. They were published by hand on 19 December 2026. Nothing deploys them automatically.

### Phi, the helper
Phi works without any AI model: written explanations, a search over this project's own texts, and calculators. How it works, how to connect an AI model (Anthropic, OpenAI, Gemini, or free with Ollama), and its limits: [docs/PHI.md](docs/PHI.md).

## 🚀 Usage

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

Check out [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines. Add new problems, fix bugs, or improve docs!

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👋 Get Involved

- Star ⭐ the repo if you like it!
- Follow me on GitHub: [@Bushraabir](https://github.com/Bushraabir)
- Tweet about it: #PhyCode #PhysicsCoding #DSA
- Join the discussion in [Issues](https://github.com/Bushraabir/PhyCode/issues)

Let's bridge the gap between Physics and Programming! 🌌💻

---

*Built with ❤️ by Bushra Khandoker. Inspired by the laws of the universe.*
