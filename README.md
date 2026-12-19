# NeuroMirror — Biological Neuron vs. Artificial Neural Network Lab

**NeuroMirror** is an interactive computational neuroscience and AI sandbox that lets students, educators, and developers observe a **real-time spiking biological neuron** side-by-side with an **artificial perceptron** under identical synaptic inputs and stress conditions.

- **Live App:** <https://neuromirror-sigma.vercel.app/>
- **Built For:** NeuroAI Hackathon 2026

## Key Features

- **Side-by-Side Live Simulation:** Compare a Leaky Integrate-and-Fire (LIF) biological neuron (resting at -70 mV, firing +40 mV action potentials across a myelin sheath) directly against an artificial neural unit (`z = Σ wᵢxᵢ + b` with Sigmoid, ReLU, and Step activations).
- **Condition Lab (5 Stress Presets):** Test how **Healthy**, **Sleep Deprived**, **Demyelination (MS)**, **Hyperexcitable**, and **AI Weight Dropout** alter biological spike thresholds, myelin conduction velocity, and artificial outputs.
- **Live Dual-Trace Oscilloscope:** Real-time SVG waveform tracking membrane potential (mV), dynamic firing threshold, hyperpolarization overshoot, and continuous AI activation simultaneously.
- **Hebbian Learning (LTP):** Apply *"neurons that fire together, wire together"* weight updates on active excitatory pathways in one click.
- **AI Neuro-Tutor:** Built-in deterministic neuroscience diagnostics with optional one-click **Gemini 2.5 Flash** or **Groq (Llama 3.3)** API integration for live Q&A.
- **Brain vs. AI Blueprint & Lab Missions:** Structured architectural comparison table plus 3 interactive missions with live completion tracking.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, Lucide Icons, custom real-time SVG animations
- **Simulation Engine:** Custom JavaScript Leaky Integrate-and-Fire (LIF) membrane dynamics + Perceptron math engine
- **AI Integration:** Built-in fallback Neuroscience Engine + Gemini / Groq REST API support
- **Deployment:** Vercel

## Run Locally

```bash
git clone [https://github.com/ayaanshaikh2513/neuromirror.git](https://github.com/ayaanshaikh2513/neuromirror.git)
cd neuromirror
npm install
npm run dev
