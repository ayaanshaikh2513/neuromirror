export const CONDITIONS = {
  healthy: {
    id: 'healthy',
    name: 'Healthy Brain',
    badge: 'Baseline',
    color: 'emerald',
    description: 'Intact myelin sheath, balanced Glutamate/GABA signaling, normal -55 mV firing threshold.',
    threshold: -55,
    myelin: 100,
    noise: 0.6,
    refractoryTicks: 10,
    dropout: [false, false, false],
    bioNote: 'Fast saltatory conduction jumps smoothly across Nodes of Ranvier.',
  },
  sleepDeprived: {
    id: 'sleepDeprived',
    name: 'Sleep Deprived',
    badge: 'Fatigue',
    color: 'amber',
    description: 'Adenosine buildup raises firing threshold (-48 mV), increases synaptic noise, and slows recovery.',
    threshold: -48,
    myelin: 85,
    noise: 3.2,
    refractoryTicks: 20,
    dropout: [false, false, false],
    bioNote: 'Requires stronger excitatory input to fire; slower refractory recovery mimics mental sluggishness.',
  },
  demyelination: {
    id: 'demyelination',
    name: 'Demyelination (MS)',
    badge: 'Pathology',
    color: 'rose',
    description: 'Damaged myelin sheath (25%) causes current leakage, slowing axon conduction and weakening output.',
    threshold: -52,
    myelin: 25,
    noise: 1.8,
    refractoryTicks: 14,
    dropout: [false, false, false],
    bioNote: 'Without insulation, action potentials crawl slowly along the axon instead of jumping node-to-node.',
  },
  hyperexcitable: {
    id: 'hyperexcitable',
    name: 'Hyperexcitable',
    badge: 'Burst',
    color: 'fuchsia',
    description: 'Lowered threshold (-61 mV) and reduced inhibitory stability trigger rapid burst firing.',
    threshold: -61,
    myelin: 100,
    noise: 2.2,
    refractoryTicks: 5,
    dropout: [false, false, false],
    bioNote: 'Models excitation/inhibition (E/I) imbalance seen in seizure-prone neural circuits.',
  },
  aiDropout: {
    id: 'aiDropout',
    name: 'AI Weight Dropout',
    badge: 'ML Stress',
    color: 'violet',
    description: 'Drops 50% of artificial excitatory pathways (x2 muted) to contrast biological vs. artificial fault tolerance.',
    threshold: -55,
    myelin: 100,
    noise: 0.6,
    refractoryTicks: 10,
    dropout: [false, true, false],
    bioNote: 'The biological neuron stays fully intact while the artificial perceptron loses its second weighted channel.',
  },
}

export const CHALLENGES = [
  {
    id: 'fire_ap',
    title: '1. Trigger an Action Potential',
    goal: 'Adjust Glutamate (x1) and GABA (x3) so the biological neuron crosses threshold and fires.',
    hint: 'Raise Glutamate (x1) above 0.7 or lower inhibitory GABA (x3).',
    check: (state) => state.totalSpikes > 0,
  },
  {
    id: 'diverge',
    title: '2. Brain vs. AI Divergence',
    goal: 'Make the AI Perceptron output > 0.70 while keeping the Biological Neuron silent (below threshold).',
    hint: 'Switch to Sleep Deprived or increase AI Bias (+b) while keeping excitatory inputs moderate.',
    check: (state) => state.aiOutput > 0.7 && !state.isFiring && state.voltage < state.threshold - 2,
  },
  {
    id: 'hebbian',
    title: '3. Hebbian Plasticity (LTP)',
    goal: 'Click "Apply Hebbian Learning" while inputs are active to wire a synapse weight above 1.40.',
    hint: 'Keep Glutamate (x1) above 0.5 and press the Hebbian Learning button twice.',
    check: (state) => state.hebbianCount > 0 && (state.weights[0] > 1.4 || state.weights[1] > 1.4),
  },
]

export function computePerceptron(inputs, weights, bias, activation, dropout = [false, false, false]) {
  const effectiveTerms = inputs.map((x, i) => (dropout[i] ? 0 : x * weights[i]))
  const z = effectiveTerms.reduce((acc, v) => acc + v, 0) + bias

  let output = 0
  if (activation === 'sigmoid') {
    output = 1 / (1 + Math.exp(-z * 2.2))
  } else if (activation === 'relu') {
    output = Math.max(0, Math.min(1, z / 2.5))
  } else {
    output = z >= 0.35 ? 1 : 0
  }

  return { z, output, effectiveTerms }
}

export function generateLocalNeuroAnalysis(snapshot, userQuestion = '') {
  const { condition, voltage, threshold, myelin, inputs, weights, bias, activation, aiZ, aiOutput, fireRate } = snapshot
  const netBioDrive = inputs[0] * weights[0] + inputs[1] * weights[1] + inputs[2] * weights[2]

  const lines = []

  if (userQuestion.trim()) {
    lines.push(`**Lab Response to "${userQuestion.trim()}":**`)
  } else {
    lines.push(`**Live State Diagnosis (${condition.name}):**`)
  }

  if (fireRate > 0) {
    lines.push(
      `• **Biological Neuron (Firing at ~${fireRate} Hz):** Net synaptic drive (${netBioDrive.toFixed(2)}) pushed membrane potential past the **${threshold} mV** threshold, opening voltage-gated Na+ channels for an all-or-nothing Action Potential (+40 mV).`
    )
  } else {
    lines.push(
      `• **Biological Neuron (Sub-threshold at ${voltage.toFixed(1)} mV):** Excitatory Glutamate/Dopamine input isn't strong enough to overcome inhibitory GABA (${(inputs[2] * weights[2]).toFixed(2)}) and reach the **${threshold} mV** threshold.`
    )
  }

  if (myelin < 50) {
    lines.push(
      `• **Myelin Pathology Alert (${myelin}%):** Severe demyelination disrupts saltatory conduction across Nodes of Ranvier, dramatically slowing signal propagation down the axon.`
    )
  }

  lines.push(
    `• **Artificial Perceptron (${activation.toUpperCase()}):** Computed weighted sum z = ${aiZ.toFixed(2)} (with bias ${bias >= 0 ? '+' : ''}${bias.toFixed(2)}) → continuous output **${aiOutput.toFixed(2)}**.`
  )

  const bioActive = fireRate > 0
  const aiActive = aiOutput >= 0.5
  if (bioActive !== aiActive) {
    lines.push(
      `• **Key Brain vs. AI Divergence:** Here the two systems disagree! Biological neurons obey discrete time-dependent spike thresholds and refractory periods, whereas standard perceptrons compute instantaneous smooth activations.`
    )
  } else {
    lines.push(
      `• **Brain–AI Parallel:** Both models agree on activation right now—mirroring how biological synaptic strengths (LTP/LTD) directly inspired artificial neural network weights.`
    )
  }

  return lines.join('\n\n')
}

export async function askNeuroTutor({ provider, apiKey, snapshot, question }) {
  const prompt = `You are NeuroMirror's concise Neuroscience & AI Lab Tutor for a hackathon demo.
Current live simulation telemetry:
- Condition Preset: ${snapshot.condition.name} (${snapshot.condition.description})
- Biological Neuron: Membrane voltage ${snapshot.voltage.toFixed(1)} mV, Threshold ${snapshot.threshold} mV, Myelin ${snapshot.myelin}%, Firing rate ${snapshot.fireRate} Hz
- Inputs: x1 Glutamate=${snapshot.inputs[0].toFixed(2)} (w1=${snapshot.weights[0].toFixed(2)}), x2 Dopamine=${snapshot.inputs[1].toFixed(2)} (w2=${snapshot.weights[1].toFixed(2)}), x3 GABA inhibitory=${snapshot.inputs[2].toFixed(2)} (w3=${snapshot.weights[2].toFixed(2)})
- Artificial Perceptron: Activation=${snapshot.activation}, Bias=${snapshot.bias.toFixed(2)}, Weighted sum z=${snapshot.aiZ.toFixed(2)}, Output=${snapshot.aiOutput.toFixed(2)}

User question: ${question || 'Analyze the exact difference between what my biological neuron and artificial perceptron are doing right now in 3 crisp bullet points.'}
Keep your answer under 120 words, scientifically accurate, and easy for a high-school hackathon judge to appreciate.`

  if (!apiKey) {
    return {
      source: 'Built-In Neuroscience Engine',
      text: generateLocalNeuroAnalysis(snapshot, question),
    }
  }

  try {
    if (provider === 'groq') {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.5,
          max_tokens: 240,
        }),
      })
      if (!res.ok) throw new Error(`Groq HTTP ${res.status}`)
      const data = await res.json()
      return {
        source: 'Groq AI (Llama 3.3)',
        text: data.choices?.[0]?.message?.content || generateLocalNeuroAnalysis(snapshot, question),
      }
    } else {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      )
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`)
      const data = await res.json()
      return {
        source: 'Gemini 2.5 Flash',
        text: data.candidates?.[0]?.content?.parts?.[0]?.text || generateLocalNeuroAnalysis(snapshot, question),
      }
    }
  } catch (err) {
    return {
      source: 'Built-In Engine (API Fallback)',
      text: generateLocalNeuroAnalysis(snapshot, question) + `\n\n*(Note: Live API fallback triggered — ${err.message})*`,
    }
  }
}