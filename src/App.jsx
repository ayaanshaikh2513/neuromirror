import { useState, useEffect, useRef } from 'react'
import {
  Brain,
  Cpu,
  Zap,
  Activity,
  Sparkles,
  RotateCcw,
  Play,
  Pause,
  Settings,
  CheckCircle2,
  Trophy,
  FlaskConical,
  Send,
  X,
  BookOpen,
  Layers,
  ArrowRight,
} from 'lucide-react'
import {
  CONDITIONS,
  CHALLENGES,
  computePerceptron,
  askNeuroTutor,
} from './neuroEngine'

const BLUEPRINT_ROWS = [
  {
    dimension: 'Signal Encoding',
    bio: 'All-or-nothing electrical spikes (+40 mV Action Potentials) & firing rate over time.',
    ai: 'Continuous floating-point numbers (0.00 to 1.00) via Sigmoid, ReLU, or Step.',
    takeaway: 'Timing carries information in brains; magnitude carries information in standard ANNs.',
  },
  {
    dimension: 'Learning Mechanism',
    bio: 'Local Hebbian plasticity (LTP/LTD) — "neurons that fire together, wire together."',
    ai: 'Global Backpropagation & gradient descent adjusting weights using loss error.',
    takeaway: 'Brains learn locally without needing a global error signal sent backward.',
  },
  {
    dimension: 'Energy Efficiency',
    bio: '~20 Watts total for ~86 billion neurons (sparse, event-driven spiking).',
    ai: 'Hundreds of Watts to Megawatts on GPUs (dense matrix math every cycle).',
    takeaway: 'Event-driven spiking is inspiring next-gen low-power Neuromorphic chips.',
  },
  {
    dimension: 'Signal Speed & Insulation',
    bio: 'Myelin sheath enables fast saltatory conduction across Nodes of Ranvier.',
    ai: 'Instantaneous clock-synced tensor passes with zero physical travel delay.',
    takeaway: 'Myelin damage (like MS) slows biological signals even when weights are intact.',
  },
  {
    dimension: 'Fault Tolerance',
    bio: 'Graceful degradation with biological redundancy, though sensitive to E/I imbalance.',
    ai: 'Regularized with Dropout during training, but brittle under out-of-distribution noise.',
    takeaway: 'Testing conditions side-by-side reveals why AI still struggles to generalize like brains.',
  },
]

function renderFormattedText(text) {
  return text.split('\n').map((line, lineIdx) => {
    if (!line.trim()) return <div key={lineIdx} className="h-2" />
    const parts = line.split(/(\*\*.*?\*\*)/g)
    return (
      <p key={lineIdx} className="leading-relaxed">
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx} className="font-semibold text-white">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    )
  })
}

export default function App() {
  const [activeTab, setActiveTab] = useState('lab') // 'lab' | 'blueprint'

  // Core simulation parameters
  const [conditionId, setConditionId] = useState('healthy')
  const [inputs, setInputs] = useState([0.65, 0.45, 0.25]) // x1 Glutamate, x2 Dopamine, x3 GABA
  const [weights, setWeights] = useState([1.0, 0.8, -0.9]) // w1, w2, w3
  const [bias, setBias] = useState(-0.15)
  const [activation, setActivation] = useState('sigmoid')
  const [myelin, setMyelin] = useState(100)
  const [isRunning, setIsRunning] = useState(true)

  // Live physiological state
  const [voltage, setVoltage] = useState(-70)
  const [phase, setPhase] = useState('resting') // resting | firing | refractory
  const [pulses, setPulses] = useState([])
  const [history, setHistory] = useState(() => Array(90).fill({ v: -70, ai: 0.3 }))
  const [totalSpikes, setTotalSpikes] = useState(0)
  const [recentSpikeTimes, setRecentSpikeTimes] = useState([])
  const [hebbianCount, setHebbianCount] = useState(0)
  const [toast, setToast] = useState('')

  // AI Neuro-Tutor state
  const [showKeyModal, setShowKeyModal] = useState(false)
  const [aiProvider, setAiProvider] = useState('gemini')
  const [apiKey, setApiKey] = useState(
    import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GROQ_API_KEY || ''
  )
  const [question, setQuestion] = useState('')
  const [tutorLoading, setTutorLoading] = useState(false)
  const [tutorResponse, setTutorResponse] = useState({
    source: 'Built-In Neuroscience Engine',
    text: 'Adjust any neurotransmitter slider or switch Brain Conditions above, then click **Analyze Live State** to compare biological action potentials with artificial perceptron math.',
  })

  const condition = CONDITIONS[conditionId]
  const perceptron = computePerceptron(inputs, weights, bias, activation, condition.dropout)

  const simRef = useRef({
    voltage: -70,
    phase: 'resting',
    refractoryLeft: 0,
    boostPulse: 0,
  })
  const paramsRef = useRef({ inputs, weights, myelin, condition, aiOutput: perceptron.output })
  paramsRef.current = { inputs, weights, myelin, condition, aiOutput: perceptron.output }

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  const applyCondition = (id) => {
    const c = CONDITIONS[id]
    setConditionId(id)
    setMyelin(c.myelin)
    showToast(`Condition loaded: ${c.name}`)
  }

  const jumpToLabExperiment = (id) => {
    applyCondition(id)
    setActiveTab('lab')
    if (id === 'demyelination' || id === 'hyperexcitable') {
      setInputs([0.8, 0.55, 0.15])
    }
  }

  const triggerManualStimulus = () => {
    simRef.current.boostPulse = 26
    showToast('Injected +26 mV depolarizing pulse into soma!')
  }

  const applyHebbianLearning = () => {
    setWeights((prev) => [
      Number(Math.min(2.0, prev[0] + (inputs[0] > 0.4 ? 0.25 : -0.05)).toFixed(2)),
      Number(Math.min(2.0, prev[1] + (inputs[1] > 0.4 ? 0.25 : -0.05)).toFixed(2)),
      prev[2],
    ])
    setHebbianCount((c) => c + 1)
    showToast('Hebbian LTP applied: active excitatory synapses strengthened!')
  }

  const resetLab = () => {
    setConditionId('healthy')
    setInputs([0.65, 0.45, 0.25])
    setWeights([1.0, 0.8, -0.9])
    setBias(-0.15)
    setActivation('sigmoid')
    setMyelin(100)
    setTotalSpikes(0)
    setRecentSpikeTimes([])
    setHebbianCount(0)
    setPulses([])
    simRef.current = { voltage: -70, phase: 'resting', refractoryLeft: 0, boostPulse: 0 }
    showToast('Lab reset to Healthy Baseline')
  }

  useEffect(() => {
    if (!isRunning) return

    const timer = setInterval(() => {
      const s = simRef.current
      const { inputs: inp, weights: w, myelin: my, condition: cond, aiOutput } = paramsRef.current
      const now = Date.now()

      const excDrive = (inp[0] * w[0] + inp[1] * w[1]) * 13.5
      const inhDrive = inp[2] * w[2] * 14.0
      const noise = (Math.random() - 0.5) * 2 * cond.noise
      const boost = s.boostPulse
      s.boostPulse = 0

      if (s.phase === 'firing') {
        s.voltage = -80
        s.phase = 'refractory'
        s.refractoryLeft = cond.refractoryTicks
      } else if (s.phase === 'refractory') {
        s.voltage += (-70 - s.voltage) * 0.25
        s.refractoryLeft -= 1
        if (s.refractoryLeft <= 0) {
          s.phase = 'resting'
        }
      } else {
        const target = -70 + excDrive + inhDrive + boost + noise
        s.voltage += (target - s.voltage) * 0.35

        if (s.voltage >= cond.threshold) {
          s.voltage = 40
          s.phase = 'firing'
          setTotalSpikes((c) => c + 1)
          setRecentSpikeTimes((times) => [...times.filter((t) => now - t < 2000), now])
          setPulses((prev) => [...prev.slice(-5), { id: now + Math.random(), progress: 0 }])
        }
      }

      const conductionStep = 0.035 + (my / 100) * 0.11
      setPulses((prev) =>
        prev
          .map((p) => ({ ...p, progress: p.progress + conductionStep }))
          .filter((p) => p.progress <= 1)
      )

      setVoltage(s.voltage)
      setPhase(s.phase)
      setHistory((prev) => [...prev.slice(1), { v: s.voltage, ai: aiOutput }])
    }, 55)

    return () => clearInterval(timer)
  }, [isRunning])

  const nowTs = Date.now()
  const fireRate = Math.round(recentSpikeTimes.filter((t) => nowTs - t < 2000).length / 2)

  const snapshot = {
    condition,
    voltage,
    threshold: condition.threshold,
    myelin,
    inputs,
    weights,
    bias,
    activation,
    aiZ: perceptron.z,
    aiOutput: perceptron.output,
    fireRate,
    isFiring: phase === 'firing' || fireRate > 0,
    totalSpikes,
    hebbianCount,
  }

  const handleAskTutor = async (customQ = '') => {
    setTutorLoading(true)
    const result = await askNeuroTutor({
      provider: aiProvider,
      apiKey: apiKey.trim(),
      snapshot,
      question: customQ,
    })
    setTutorResponse(result)
    setTutorLoading(false)
    if (customQ) setQuestion('')
  }

  const bioPath = history
    .map((pt, i) => {
      const x = (i / (history.length - 1)) * 520
      const clamped = Math.max(-90, Math.min(50, pt.v))
      const y = 125 - ((clamped + 90) / 140) * 110
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')

  const aiPath = history
    .map((pt, i) => {
      const x = (i / (history.length - 1)) * 520
      const y = 120 - Math.max(0, Math.min(1, pt.ai)) * 95
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')

  const thresholdY = 125 - ((condition.threshold + 90) / 140) * 110
  const somaGlow = Math.max(0, Math.min(1, (voltage + 75) / 55))
  const completedChallenges = CHALLENGES.filter((ch) => ch.check(snapshot)).length

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-12">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 shadow-lg shadow-cyan-500/20">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">
                Neuro<span className="text-cyan-400">Mirror</span>
              </h1>
              <p className="text-xs text-slate-400">
                Biological Neuron vs. Artificial Neural Network Lab
              </p>
            </div>
          </div>

          {/* View Switcher */}
          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900 p-1">
            <button
              onClick={() => setActiveTab('lab')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'lab'
                  ? 'bg-cyan-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5" /> Interactive Lab
            </button>
            <button
              onClick={() => setActiveTab('blueprint')}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeTab === 'blueprint'
                  ? 'bg-violet-500 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> Brain vs. AI Blueprint
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'lab' && (
              <>
                <button
                  onClick={triggerManualStimulus}
                  className="flex items-center gap-1.5 rounded-lg bg-cyan-500/15 px-3 py-1.5 text-xs font-semibold text-cyan-300 ring-1 ring-cyan-500/40 transition hover:bg-cyan-500/25 cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" /> Inject Stimulus
                </button>
                <button
                  onClick={applyHebbianLearning}
                  className="flex items-center gap-1.5 rounded-lg bg-violet-500/15 px-3 py-1.5 text-xs font-semibold text-violet-300 ring-1 ring-violet-500/40 transition hover:bg-violet-500/25 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Hebbian Learning
                </button>
                <button
                  onClick={() => setIsRunning((r) => !r)}
                  className="flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                >
                  {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {isRunning ? 'Pause' : 'Resume'}
                </button>
                <button
                  onClick={resetLab}
                  className="flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-700 cursor-pointer"
                  title="Reset Lab"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </>
            )}
            <button
              onClick={() => setShowKeyModal(true)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5 text-cyan-400" />
              {apiKey ? `${aiProvider.toUpperCase()} Connected` : 'AI Key (Optional)'}
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl border border-cyan-500/40 bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-cyan-200 shadow-2xl">
          {toast}
        </div>
      )}

      {activeTab === 'lab' ? (
        <main className="mx-auto mt-5 max-w-7xl space-y-5 px-4">
          {/* Condition Presets Strip */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-cyan-400" />
                <h2 className="text-sm font-semibold text-white">Condition Lab — Stress-Test Brain vs. AI</h2>
              </div>
              <span className="text-xs text-slate-400">{condition.bioNote}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {Object.values(CONDITIONS).map((c) => {
                const active = conditionId === c.id
                return (
                  <button
                    key={c.id}
                    onClick={() => applyCondition(c.id)}
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/10'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-white">{c.name}</span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-400">{c.description}</p>
                  </button>
                )
              })}
            </div>
          </section>

          {/* Side-by-Side Visualizers */}
          <section className="grid gap-5 lg:grid-cols-2">
            {/* LEFT: BIOLOGICAL NEURON */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-white">Biological Neuron (Spiking LIF)</h2>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono font-semibold ${
                      phase === 'firing'
                        ? 'bg-cyan-400 text-slate-950'
                        : phase === 'refractory'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-slate-800 text-cyan-300'
                    }`}
                  >
                    {voltage.toFixed(1)} mV
                  </span>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-slate-300">
                    {fireRate} Hz
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950 p-2">
                <svg viewBox="0 0 460 190" className="h-48 w-full">
                  <defs>
                    <radialGradient id="somaGrad">
                      <stop offset="0%" stopColor={phase === 'firing' ? '#67e8f9' : '#22d3ee'} />
                      <stop offset="100%" stopColor="#0f172a" />
                    </radialGradient>
                    <filter id="glow">
                      <feGaussianBlur stdDeviation="3.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>

                  {/* Dendrites */}
                  <path
                    d="M 28 38 Q 75 55 110 85"
                    fill="none"
                    stroke="#34d399"
                    strokeWidth={2 + inputs[0] * 3}
                    opacity={0.35 + inputs[0] * 0.65}
                  />
                  <path
                    d="M 28 95 Q 72 95 106 95"
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth={2 + inputs[1] * 3}
                    opacity={0.35 + inputs[1] * 0.65}
                  />
                  <path
                    d="M 28 152 Q 75 135 110 105"
                    fill="none"
                    stroke="#fb7185"
                    strokeWidth={2 + inputs[2] * 3}
                    opacity={0.35 + inputs[2] * 0.65}
                  />

                  {/* Dendrite Labels */}
                  <text x="12" y="28" fill="#34d399" fontSize="10" fontWeight="600">Glutamate (+)</text>
                  <text x="12" y="84" fill="#38bdf8" fontSize="10" fontWeight="600">Dopamine (+)</text>
                  <text x="12" y="172" fill="#fb7185" fontSize="10" fontWeight="600">GABA (-)</text>

                  {/* Axon core */}
                  <line x1="150" y1="95" x2="395" y2="95" stroke="#334155" strokeWidth="6" strokeLinecap="round" />

                  {/* Myelin Sheath Segments */}
                  {[175, 232, 289, 346].map((mx, idx) => (
                    <rect
                      key={idx}
                      x={mx}
                      y="83"
                      width="42"
                      height="24"
                      rx="11"
                      fill="#1e293b"
                      stroke="#38bdf8"
                      strokeWidth="1.5"
                      opacity={Math.max(0.12, myelin / 100)}
                    />
                  ))}
                  <text x="282" y="128" fill="#94a3b8" fontSize="10" textAnchor="middle">
                    Myelin Sheath ({myelin}%) — Nodes of Ranvier
                  </text>

                  {/* Axon Terminals */}
                  <path d="M 395 95 Q 418 75 438 62" fill="none" stroke="#475569" strokeWidth="3" />
                  <path d="M 395 95 Q 420 95 442 95" fill="none" stroke="#475569" strokeWidth="3" />
                  <path d="M 395 95 Q 418 115 438 128" fill="none" stroke="#475569" strokeWidth="3" />
                  {[62, 95, 128].map((ty, idx) => {
                    const arrived = pulses.some((p) => p.progress > 0.85)
                    return (
                      <circle
                        key={idx}
                        cx="442"
                        cy={ty}
                        r={arrived ? 7 : 5}
                        fill={arrived ? '#22d3ee' : '#334155'}
                        filter={arrived ? 'url(#glow)' : undefined}
                      />
                    )
                  })}

                  {/* Soma (Cell Body) */}
                  <circle
                    cx="130"
                    cy="95"
                    r={28 + (phase === 'firing' ? 4 : 0)}
                    fill="url(#somaGrad)"
                    stroke={phase === 'firing' ? '#67e8f9' : '#0891b2'}
                    strokeWidth={2 + somaGlow * 2}
                    filter={phase === 'firing' ? 'url(#glow)' : undefined}
                  />
                  <circle cx="130" cy="95" r="10" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.5" />
                  <text x="130" y="148" fill="#cbd5e1" fontSize="10" textAnchor="middle">
                    Soma (Threshold {condition.threshold} mV)
                  </text>

                  {/* Traveling Action Potential Pulses */}
                  {pulses.map((p) => (
                    <circle
                      key={p.id}
                      cx={155 + p.progress * 245}
                      cy="95"
                      r={myelin < 40 ? 5 : 8}
                      fill="#22d3ee"
                      filter="url(#glow)"
                      opacity={myelin < 40 ? 0.65 : 1}
                    />
                  ))}
                </svg>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                <span>Phase: <strong className="uppercase text-cyan-300">{phase}</strong></span>
                <span>Total Spikes: <strong className="text-white">{totalSpikes}</strong></span>
                <span>Conduction: <strong className="text-white">{myelin >= 70 ? 'Saltatory (Fast)' : 'Impaired (Slow)'}</strong></span>
              </div>
            </div>

            {/* RIGHT: ARTIFICIAL PERCEPTRON */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-violet-400" />
                  <h2 className="text-sm font-semibold text-white">Artificial Perceptron (Neural Unit)</h2>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-slate-300">
                    z = {perceptron.z.toFixed(2)}
                  </span>
                  <span className="rounded-full bg-violet-500/20 px-2.5 py-0.5 font-mono font-semibold text-violet-300">
                    y = {perceptron.output.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800/80 bg-slate-950 p-2">
                <svg viewBox="0 0 460 190" className="h-48 w-full">
                  {[
                    { y: 40, idx: 0, label: 'x₁' },
                    { y: 95, idx: 1, label: 'x₂' },
                    { y: 150, idx: 2, label: 'x₃' },
                  ].map(({ y, idx, label }) => {
                    const dropped = condition.dropout[idx]
                    const w = weights[idx]
                    const edgeColor = dropped ? '#475569' : w >= 0 ? '#a78bfa' : '#fb7185'
                    return (
                      <g key={idx}>
                        <line
                          x1="68"
                          y1={y}
                          x2="205"
                          y2="95"
                          stroke={edgeColor}
                          strokeWidth={dropped ? 1.5 : 1.5 + Math.abs(w) * 2.2}
                          strokeDasharray={dropped ? '5 4' : undefined}
                          opacity={dropped ? 0.4 : 0.85}
                        />
                        <circle cx="52" cy={y} r="18" fill="#0f172a" stroke={edgeColor} strokeWidth="2" />
                        <text x="52" y={y - 2} fill="#e2e8f0" fontSize="10" textAnchor="middle" fontWeight="700">
                          {label}
                        </text>
                        <text x="52" y={y + 10} fill="#94a3b8" fontSize="9" textAnchor="middle">
                          {inputs[idx].toFixed(2)}
                        </text>
                        <text
                          x="132"
                          y={y + (idx === 0 ? 15 : idx === 2 ? -10 : -8)}
                          fill={dropped ? '#f43f5e' : '#cbd5e1'}
                          fontSize="10"
                          textAnchor="middle"
                        >
                          {dropped ? 'DROPPED' : `w${idx + 1}=${w.toFixed(2)}`}
                        </text>
                      </g>
                    )
                  })}

                  <line x1="225" y1="32" x2="225" y2="66" stroke="#fbbf24" strokeWidth="2" strokeDasharray="3 3" />
                  <rect x="193" y="10" width="64" height="22" rx="6" fill="#1e293b" stroke="#fbbf24" />
                  <text x="225" y="25" fill="#fde68a" fontSize="10" textAnchor="middle" fontWeight="600">
                    b = {bias >= 0 ? '+' : ''}{bias.toFixed(2)}
                  </text>

                  <circle cx="225" cy="95" r="28" fill="#1e1b4b" stroke="#8b5cf6" strokeWidth="2.5" />
                  <text x="225" y="92" fill="#fff" fontSize="14" textAnchor="middle" fontWeight="700">Σ</text>
                  <text x="225" y="108" fill="#c4b5fd" fontSize="10" textAnchor="middle">
                    {perceptron.z.toFixed(2)}
                  </text>

                  <line x1="253" y1="95" x2="295" y2="95" stroke="#8b5cf6" strokeWidth="2.5" />

                  <rect x="295" y="68" width="68" height="54" rx="10" fill="#0f172a" stroke="#a78bfa" strokeWidth="2" />
                  <text x="329" y="90" fill="#c4b5fd" fontSize="10" textAnchor="middle" fontWeight="700">
                    {activation.toUpperCase()}
                  </text>
                  <text x="329" y="107" fill="#94a3b8" fontSize="9" textAnchor="middle">f(z)</text>

                  <line x1="363" y1="95" x2="395" y2="95" stroke="#a78bfa" strokeWidth={2 + perceptron.output * 3} />

                  <circle
                    cx="420"
                    cy="95"
                    r="23"
                    fill={perceptron.output > 0.5 ? '#7c3aed' : '#1e293b'}
                    stroke="#c4b5fd"
                    strokeWidth="2.5"
                  />
                  <text x="420" y="92" fill="#fff" fontSize="11" textAnchor="middle" fontWeight="700">
                    {perceptron.output.toFixed(2)}
                  </text>
                  <text x="420" y="106" fill="#ddd6fe" fontSize="8" textAnchor="middle">OUTPUT</text>
                </svg>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-400">Activation:</span>
                  {['sigmoid', 'relu', 'step'].map((fn) => (
                    <button
                      key={fn}
                      onClick={() => setActivation(fn)}
                      className={`rounded-md px-2 py-0.5 font-medium uppercase cursor-pointer ${
                        activation === fn
                          ? 'bg-violet-500 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {fn}
                    </button>
                  ))}
                </div>
                <span className="text-slate-400">
                  Status:{' '}
                  <strong className={perceptron.output >= 0.5 ? 'text-violet-300' : 'text-slate-300'}>
                    {perceptron.output >= 0.5 ? 'ACTIVE' : 'QUIET'}
                  </strong>
                </span>
              </div>
            </div>
          </section>

          {/* Oscilloscope + Controls Row */}
          <section className="grid gap-5 lg:grid-cols-12">
            {/* Live Oscilloscope */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-7">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-cyan-400" />
                  <h2 className="text-sm font-semibold text-white">Live Membrane Potential & AI Output Oscilloscope</h2>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 text-cyan-300">
                    <span className="h-2 w-2 rounded-full bg-cyan-400" /> Bio Voltage (mV)
                  </span>
                  <span className="flex items-center gap-1 text-violet-300">
                    <span className="h-2 w-2 rounded-full bg-violet-400" /> AI Output (0–1)
                  </span>
                  <span className="flex items-center gap-1 text-amber-300">
                    <span className="h-0.5 w-3 bg-amber-400" /> Threshold ({condition.threshold} mV)
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <svg viewBox="0 0 520 140" className="h-40 w-full">
                  {[25, 60, 95, 125].map((gy) => (
                    <line key={gy} x1="0" y1={gy} x2="520" y2={gy} stroke="#1e293b" strokeWidth="1" />
                  ))}
                  <line
                    x1="0"
                    y1={thresholdY}
                    x2="520"
                    y2={thresholdY}
                    stroke="#f59e0b"
                    strokeWidth="1.2"
                    strokeDasharray="5 4"
                  />
                  <path d={aiPath} fill="none" stroke="#a78bfa" strokeWidth="2" opacity="0.85" />
                  <path d={bioPath} fill="none" stroke="#22d3ee" strokeWidth="2.4" />
                  <text x="6" y="18" fill="#64748b" fontSize="9">+40 mV Peak</text>
                  <text x="6" y="135" fill="#64748b" fontSize="9">-80 mV Hyperpolarization</text>
                </svg>
              </div>

              {/* Interactive Challenges */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    Interactive Lab Missions ({completedChallenges}/{CHALLENGES.length})
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {CHALLENGES.map((ch) => {
                    const done = ch.check(snapshot)
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-xl border p-2.5 text-xs ${
                          done
                            ? 'border-emerald-500/50 bg-emerald-500/10'
                            : 'border-slate-800 bg-slate-950/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 font-semibold text-white">
                          <span>{ch.title}</span>
                          {done && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{ch.goal}</p>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Interactive Controls */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-5">
              <h2 className="mb-3 text-sm font-semibold text-white">Synaptic Inputs & Network Parameters</h2>
              <div className="space-y-3.5 text-xs">
                {[
                  { label: 'x₁ Glutamate (Excitatory)', idx: 0, color: 'text-emerald-400', wMin: 0, wMax: 2 },
                  { label: 'x₂ Dopamine (Excitatory)', idx: 1, color: 'text-sky-400', wMin: 0, wMax: 2 },
                  { label: 'x₃ GABA (Inhibitory)', idx: 2, color: 'text-rose-400', wMin: -2, wMax: 0 },
                ].map((ch) => (
                  <div key={ch.idx} className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3">
                    <div className="mb-1.5 flex justify-between font-medium">
                      <span className={ch.color}>{ch.label}</span>
                      <span className="font-mono text-slate-300">
                        Input: {inputs[ch.idx].toFixed(2)} | Weight: {weights[ch.idx].toFixed(2)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[10px] text-slate-400">Signal Strength</span>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={inputs[ch.idx]}
                          onChange={(e) => {
                            const next = [...inputs]
                            next[ch.idx] = parseFloat(e.target.value)
                            setInputs(next)
                          }}
                          className="w-full"
                        />
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400">Synaptic Weight (w{ch.idx + 1})</span>
                        <input
                          type="range"
                          min={ch.wMin}
                          max={ch.wMax}
                          step="0.05"
                          value={weights[ch.idx]}
                          onChange={(e) => {
                            const next = [...weights]
                            next[ch.idx] = parseFloat(e.target.value)
                            setWeights(next)
                          }}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800/90 bg-slate-950/70 p-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-cyan-300">Myelin Integrity</span>
                      <span className="font-mono">{myelin}%</span>
                    </div>
                    <input
                      type="range"
                      min="10"
                      max="100"
                      step="5"
                      value={myelin}
                      onChange={(e) => setMyelin(parseInt(e.target.value, 10))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-amber-300">AI Bias (b)</span>
                      <span className="font-mono">{bias.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min="-1.5"
                      max="1.5"
                      step="0.05"
                      value={bias}
                      onChange={(e) => setBias(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* AI Neuro-Tutor Panel */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-400" />
                <h2 className="text-sm font-semibold text-white">AI Neuro-Tutor</h2>
                <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-cyan-300">
                  {tutorResponse.source}
                </span>
              </div>
              <button
                onClick={() => handleAskTutor('')}
                disabled={tutorLoading}
                className="rounded-lg bg-gradient-to-r from-cyan-500 to-violet-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {tutorLoading ? 'Analyzing...' : 'Analyze Live State'}
              </button>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 text-xs text-slate-200 space-y-1">
              {renderFormattedText(tutorResponse.text)}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (question.trim()) handleAskTutor(question)
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask anything about the live brain vs. AI state (e.g., Why does myelin speed up spikes?)"
                className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={tutorLoading || !question.trim()}
                className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-cyan-300 hover:bg-slate-700 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" /> Ask
              </button>
            </form>
          </section>
        </main>
      ) : (
        /* BRAIN VS. AI BLUEPRINT TAB */
        <main className="mx-auto mt-6 max-w-7xl space-y-6 px-4">
          <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-violet-950/40 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="max-w-2xl">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 text-xs font-semibold text-cyan-300">
                  <Layers className="h-3.5 w-3.5" /> Neuroscience ↔ Artificial Intelligence Architecture
                </div>
                <h2 className="text-2xl font-bold text-white">
                  How Biological Neurons Inspired Modern AI — and Where They Diverge
                </h2>
                <p className="mt-2 text-sm text-slate-300">
                  Modern deep learning borrowed its core building block from the 1943 McCulloch–Pitts neuron and Hebbian plasticity, yet biological brains still outperform silicon on energy efficiency, continual learning, and real-time temporal coding.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('lab')}
                className="flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
              >
                Back to Live Simulator <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>

          {/* Scientific Comparison Table */}
          <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="border-b border-slate-800 px-5 py-3.5">
              <h3 className="text-sm font-semibold text-white">Side-by-Side Computational Comparison</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950/90 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Dimension</th>
                    <th className="px-5 py-3 text-cyan-300">Biological Neuron (LIF Model)</th>
                    <th className="px-5 py-3 text-violet-300">Artificial Perceptron (ANN)</th>
                    <th className="px-5 py-3 text-amber-300">Why It Matters</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {BLUEPRINT_ROWS.map((row) => (
                    <tr key={row.dimension} className="hover:bg-slate-800/30">
                      <td className="px-5 py-3.5 font-semibold text-white">{row.dimension}</td>
                      <td className="px-5 py-3.5 text-slate-300">{row.bio}</td>
                      <td className="px-5 py-3.5 text-slate-300">{row.ai}</td>
                      <td className="px-5 py-3.5 text-slate-400">{row.takeaway}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Guided Interactive Experiments */}
          <section className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'Experiment 1: Demyelination Slowdown',
                desc: 'Observe how losing 75% myelin integrity disrupts saltatory conduction along Nodes of Ranvier while the AI perceptron stays unaffected.',
                preset: 'demyelination',
                badge: 'Neuropathology',
              },
              {
                title: 'Experiment 2: Sleep-Deprived Threshold',
                desc: 'See how adenosine raises the firing threshold to -48 mV, creating divergence where the AI stays ACTIVE while the tired brain falls silent.',
                preset: 'sleepDeprived',
                badge: 'Cognitive Fatigue',
              },
              {
                title: 'Experiment 3: AI Weight Dropout',
                desc: 'Mute an artificial pathway (x₂ dropped) to see how ML regularization impacts perceptron sum z compared to an intact biological neuron.',
                preset: 'aiDropout',
                badge: 'Deep Learning',
              },
            ].map((exp) => (
              <div
                key={exp.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
              >
                <div>
                  <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-cyan-300">
                    {exp.badge}
                  </span>
                  <h3 className="mt-2.5 text-sm font-bold text-white">{exp.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{exp.desc}</p>
                </div>
                <button
                  onClick={() => jumpToLabExperiment(exp.preset)}
                  className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 py-2 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/20 cursor-pointer"
                >
                  Run in Simulator <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </section>

          {/* Future Bridge Card */}
          <section className="rounded-2xl border border-violet-500/30 bg-violet-950/20 p-5">
            <h3 className="text-sm font-bold text-violet-200">
              The Future Bridge: Spiking Neural Networks (SNNs) & Neuromorphic AI
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              NeuroMirror models the exact gap that third-generation AI is trying to close. By combining biological <strong className="text-white">Leaky Integrate-and-Fire (LIF)</strong> dynamics with artificial network architectures, neuromorphic hardware (like Intel Loihi) aims to run real-time edge AI at a fraction of today&apos;s GPU power—enabling smarter brain-computer interfaces (BCIs), prosthetics, and ultra-low-power robotics.
            </p>
          </section>
        </main>
      )}

      {/* Optional Gemini / Groq API Key Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Connect Live AI (Optional)</h3>
              <button onClick={() => setShowKeyModal(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-slate-400">
              NeuroMirror works out-of-the-box with its built-in Neuroscience Engine. Paste a free Gemini or Groq key to upgrade the tutor to live LLM responses.
            </p>
            <div className="mb-3 flex gap-2">
              {['gemini', 'groq'].map((p) => (
                <button
                  key={p}
                  onClick={() => setAiProvider(p)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-semibold uppercase cursor-pointer ${
                    aiProvider === p ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={`Paste your ${aiProvider.toUpperCase()} API key...`}
              className="mb-4 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
            />
            <button
              onClick={() => {
                setShowKeyModal(false)
                showToast(apiKey ? `Connected ${aiProvider.toUpperCase()} AI Tutor!` : 'Switched to Built-In Engine')
              }}
              className="w-full rounded-xl bg-cyan-500 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 cursor-pointer"
            >
              Save Settings
            </button>
          </div>
        </div>
      )}
    </div>
  )
}