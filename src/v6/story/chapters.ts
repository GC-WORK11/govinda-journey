export type ChapterId =
  | 'origin'
  | 'iit'
  | 'weekend'
  | 'alive'
  | 'signflow'
  | 'ent'
  | 'aether'
  | 'coagent'
  | 'workshop'

export type Vec3 = [number, number, number]

export type MechanicType =
  | 'build-order'
  | 'sign-match'
  | 'shard-balance'
  | 'evidence-post'
  | 'workshop-questions'

export type InteractionKind = 'lamp' | 'artifact' | 'sensor' | 'memory' | 'mechanic'

export type InteractionDef = {
  id: string
  kind: InteractionKind
  title: string
  prompt: string
  body: string[]
  position: Vec3
  radius?: number
  flag?: string
  mechanic?: MechanicType
}

export type CharacterDef = {
  id: string
  name: string
  role: string
  position: Vec3
  color: string
  accent: string
  lines: string[]
  afterLines: string[]
  radius?: number
  scale?: number
}

export type ChapterDef = {
  id: ChapterId
  index: number
  title: string
  kicker: string
  cinema: string
  place: string
  year: string
  accent: string
  ground: string
  sky: string
  fog: string
  brief: string
  objective: string
  completionLine: string
  mechanic?: MechanicType
  requiredFlags: string[]
  links: { label: string; href: string }[]
  facts: string[]
  interactions: InteractionDef[]
  characters: CharacterDef[]
}

export const CHAPTER_SPACING = 44
export const ZONE_RX = 15
export const ZONE_RZ = 16
export const BRIDGE_HALF_WIDTH = 2.35

export const chapterZ = (index: number) => -index * CHAPTER_SPACING
export const chapterById = (id: ChapterId) => CHAPTERS.find((c) => c.id === id)!

export const CHAPTERS: ChapterDef[] = [
  {
    id: 'origin',
    index: 0,
    title: 'Start here',
    kicker: 'Overview and controls',
    cinema: 'Walk through Govinda’s projects in order, from IIT Patna to recent AI builds.',
    place: 'Starting courtyard',
    year: 'overview',
    accent: '#d9825b',
    ground: '#9fbf78',
    sky: '#f1dfbf',
    fog: '#f1dfbf',
    brief:
      'This courtyard introduces the controls and links to Govinda’s portfolio and résumé. Turn on the three lamps and talk to the courtyard guide to open the gate to IIT Patna.',
    objective: 'Turn on the three lamps, then talk to the courtyard guide.',
    completionLine: 'All three lamps are on. The gate to IIT Patna is open.',
    requiredFlags: ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2', 'origin-echo-heard'],
    links: [
      { label: 'Portfolio', href: 'https://govinda-01.vercel.app' },
      { label: 'Résumé', href: 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf' },
    ],
    facts: [
      'Govinda Chauhan studies CS and Data Analytics at IIT Patna and builds software and AI projects.',
      'Links to his portfolio, résumé, and live demos are available in the journal at any time.',
    ],
    interactions: [
      {
        id: 'origin-lamp-0', kind: 'lamp', title: 'Lamp by the door', prompt: 'Turn on the lamp', flag: 'origin-lamp-0',
        body: ['First lamp is on. Two more to go in the courtyard.'], position: [-6.45, 0.42, 4.2],
      },
      {
        id: 'origin-lamp-1', kind: 'lamp', title: 'Lamp by the notebook', prompt: 'Turn on the lamp', flag: 'origin-lamp-1',
        body: ['Second lamp is on.'], position: [-4.6, 0.42, 2.45],
      },
      {
        id: 'origin-lamp-2', kind: 'lamp', title: 'Lamp by the screen', prompt: 'Turn on the lamp', flag: 'origin-lamp-2',
        body: ['Third lamp is on. Talk to the guide to open the gate ahead.'], position: [-2.75, 0.42, 0.65],
      },
      {
        id: 'origin-notebook', kind: 'memory', title: 'Notebook', prompt: 'Read the notebook',
        body: [
          'Press J anytime to open the journal and jump straight to any unlocked stop.',
          'Every stop links directly to the live site or demo.',
        ], position: [-7.15, 0.98, -0.85],
      },
      {
        id: 'origin-screen', kind: 'memory', title: 'Overview screen', prompt: 'Check the screen',
        body: [
          'Nine stops ahead: IIT Patna, weekend web apps, ALive, Sign-Flow, Ent, AETHER, Co-Agent, and school workshops.',
        ], position: [6.9, 1.15, -4.2],
      },
    ],
    characters: [
      {
        id: 'younger-echo', name: 'Courtyard guide', role: 'walkthrough guide', position: [-2.3, 0, 5.1], color: '#3b3330', accent: '#f3e9da',
        lines: [
          'Welcome to the walkthrough of Govinda’s projects.',
          'Turn on the three lamps in this courtyard to unlock the gate to IIT Patna.',
          'You can open the journal with J anytime to read project details or open live links.',
        ],
        afterLines: ['All three lamps are on. Walk through the gate to IIT Patna.'],
      },
      {
        id: 'teacher-echo', name: 'Mentor', role: 'guide', position: [8.2, 0, -6.2], color: '#5c5148', accent: '#e8d6b8',
        lines: [
          'Each stop has a quick demo or a few stations to check.',
          'Once you finish a stop, the bridge to the next project opens.',
        ],
        afterLines: ['Head through the gate when you are ready.'],
      },
    ],
  },
  {
    id: 'iit',
    index: 1,
    title: 'IIT Patna',
    kicker: 'Computer Science and Data Analytics',
    cinema: 'Studying BS Computer Science and Data Analytics at IIT Patna while building software and ML systems.',
    place: 'IIT Patna',
    year: 'college',
    accent: '#6f9a55',
    ground: '#8fb36b',
    sky: '#dcebdd',
    fog: '#dcebdd',
    brief:
      'Govinda studies BS Computer Science and Data Analytics at IIT Patna, building software and machine learning systems and sharing what he learns.',
    objective: 'Check the three campus stations: the notebook, the terminal, and the lecture bench.',
    completionLine: 'Campus stop complete. The gate to the weekend apps is open.',
    requiredFlags: ['iit-artifact-0', 'iit-artifact-1', 'iit-artifact-2'],
    links: [
      { label: 'Résumé', href: 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf' },
      { label: 'GitHub', href: 'https://github.com/GC-WORK11' },
    ],
    facts: [
      'BS Computer Science and Data Analytics at IIT Patna.',
      'Builds software and machine learning systems alongside coursework and shares what he learns.',
    ],
    interactions: [
      {
        id: 'iit-artifact-0', kind: 'artifact', title: 'Systems notebook', prompt: 'Open the notebook', flag: 'iit-artifact-0',
        body: ['Course notes mixed with sketches for side projects and small web apps.'], position: [-7.5, 0.7, 4.8],
      },
      {
        id: 'iit-artifact-1', kind: 'artifact', title: 'Campus terminal', prompt: 'Check the terminal', flag: 'iit-artifact-1',
        body: ['Running local scripts, model benchmarks, and early web builds between classes.'], position: [2.8, 0.9, -5.5],
      },
      {
        id: 'iit-artifact-2', kind: 'artifact', title: 'Lecture bench', prompt: 'Check the bench', flag: 'iit-artifact-2',
        body: ['Where most of the first prototypes started as quick notes on a laptop.'], position: [7.3, 0.55, 3.8],
      },
      {
        id: 'iit-map', kind: 'memory', title: 'Campus map', prompt: 'Read the map',
        body: ['IIT Patna campus: classes, labs, and late-evening hackathon prep.'], position: [-2.5, 1.0, 7.2],
      },
    ],
    characters: [
      {
        id: 'student', name: 'Classmate', role: 'IIT Patna student', position: [3.5, 0, 6.2], color: '#435d78', accent: '#e8d6b8',
        lines: [
          'This stop covers IIT Patna — BS in Computer Science and Data Analytics.',
          'Check the notebook, the terminal, and the lecture bench to open the next gate.',
        ],
        afterLines: ['Next stop is the weekend web apps.'],
      },
      {
        id: 'lab-partner', name: 'Lab partner', role: 'student builder', position: [-6.1, 0, -2.6], color: '#6c5b49', accent: '#9fbf78',
        lines: [
          'Most of these projects started right alongside college classes and hackathons.',
          'Once the prototype worked locally, it went online so anyone could test it.',
        ],
        afterLines: ['All three stations checked. Head toward the weekend desk.'],
      },
    ],
  },
  {
    id: 'weekend',
    index: 2,
    title: 'Weekend apps',
    kicker: 'Small tools shipped online',
    cinema: 'Small web apps shipped online: Doorway, Chalk, Remote, Kairo, and earlier builds.',
    place: 'Weekend desk',
    year: '2025–2026',
    accent: '#e0a458',
    ground: '#b5c27a',
    sky: '#f3dfb8',
    fog: '#f3dfb8',
    brief:
      'Small web products built and shipped online: CEO Hunt, Flow Pitch, Delegators Workbench, Doorway, Chalk, Remote, Kairo, and Wispr Wrap.',
    objective: 'Put the five release steps in order at the desk.',
    completionLine: 'Build order complete. The gate to ALive in Delhi is open.',
    mechanic: 'build-order',
    requiredFlags: [],
    links: [
      { label: 'Doorway', href: 'https://doorway-01.vercel.app' },
      { label: 'Chalk', href: 'https://chalk-01.vercel.app' },
      { label: 'Remote', href: 'https://remote-01.vercel.app' },
      { label: 'Kairo', href: 'https://kairo-01.vercel.app' },
    ],
    facts: [
      'Doorway runs several coding agents together and reviews their work before merging.',
      'Chalk is an AI tool for teachers, students, and parents (in progress).',
      'Remote lets Govinda run his laptop coding agents from his phone.',
      'Kairo blocks an AI agent from installing risky packages.',
    ],
    interactions: [
      {
        id: 'weekend-mechanic', kind: 'mechanic', title: 'Release board', prompt: 'Ship the build', mechanic: 'build-order',
        body: ['Five cards on the desk. Put the steps in order to ship the app.'], position: [0, 0.9, -3.8],
      },
      {
        id: 'doorway-screen', kind: 'memory', title: 'Doorway screen', prompt: 'Inspect Doorway',
        body: ['Doorway runs multiple coding agents in parallel and reviews their changes before merging.'], position: [-6.9, 1.2, -1.8],
      },
      {
        id: 'chalk-screen', kind: 'memory', title: 'Chalk screen', prompt: 'Inspect Chalk',
        body: ['Chalk is an AI workspace for teachers, students, and parents, currently in progress.'], position: [6.6, 1.2, -1.9],
      },
      {
        id: 'remote-phone', kind: 'memory', title: 'Remote phone', prompt: 'Inspect Remote',
        body: ['Remote connects a phone directly to coding agents running on a laptop.'], position: [-3.8, 0.9, 5.8],
      },
    ],
    characters: [
      {
        id: 'weekend-teammate', name: 'Teammate', role: 'builder', position: [5.8, 0, 4.4], color: '#604f42', accent: '#e0a458',
        lines: [
          'These are the smaller tools Govinda built and put online: Doorway, Chalk, Remote, and Kairo.',
          'Try the release board on the desk to unlock the next stop.',
        ],
        afterLines: ['Done. Next stop is ALive in Delhi.'],
      },
      {
        id: 'weekend-user', name: 'Early user', role: 'tester', position: [-5.5, 0, 4.9], color: '#3e4f68', accent: '#c99c6e',
        lines: [
          'Each tool solves one concrete annoyance — running coding agents from a phone, or checking packages before installing them.',
        ],
        afterLines: ['The gate to Delhi is open now.'],
      },
    ],
  },
  {
    id: 'alive',
    index: 3,
    title: 'ALive in Delhi',
    kicker: 'Street-level air quality',
    cinema: 'Maps Delhi air quality street by street using pollution monitors, satellite data, and wind.',
    place: 'Delhi street',
    year: 'Oct 2026',
    accent: '#6fa58a',
    ground: '#8fbf7a',
    sky: '#c8d5c6',
    fog: '#c8d5c6',
    brief:
      'ALive maps air quality street by street in Delhi and suggests cleaner routes. Built for a competition using pollution monitors, satellite data, and wind.',
    objective: 'Place all three street sensors to clear the map.',
    completionLine: 'All three sensors are live. The cleaner route is visible.',
    requiredFlags: ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2'],
    links: [
      { label: 'ALive', href: 'https://delhi-is-alive.vercel.app' },
      { label: 'Demo', href: 'https://govinda-demos.vercel.app/alive' },
    ],
    facts: [
      '30+ real users and checked at seven new locations in Delhi.',
      'Current version is 2× as accurate as the first release.',
      'Combines pollution monitors, satellite data, and wind to estimate street-level air quality.',
    ],
    interactions: [
      {
        id: 'alive-sensor-0', kind: 'sensor', title: 'Sensor 1: the crossing', prompt: 'Place the sensor', flag: 'alive-sensor-0',
        body: ['First sensor online at the crossing, reading local particulate levels.'], position: [-3.0, 0.85, 2.8],
      },
      {
        id: 'alive-sensor-1', kind: 'sensor', title: 'Sensor 2: the market edge', prompt: 'Place the sensor', flag: 'alive-sensor-1',
        body: ['Second sensor online near the market. Local air varies street by street.'], position: [2.0, 0.85, -6.8],
      },
      {
        id: 'alive-sensor-2', kind: 'sensor', title: 'Sensor 3: the school lane', prompt: 'Place the sensor', flag: 'alive-sensor-2',
        body: ['Third sensor online. ALive now maps the cleaner side-street route.'], position: [3.0, 0.85, 3.4],
      },
      {
        id: 'alive-map', kind: 'memory', title: 'Street air map', prompt: 'Read the map',
        body: ['30+ real users, checked at seven new Delhi locations, and 2× as accurate as the first version.'], position: [2.8, 1.0, 5.7],
      },
    ],
    characters: [
      {
        id: 'commuter', name: 'Commuter', role: 'Delhi commuter', position: [-5.7, 0, 5.2], color: '#4c5963', accent: '#8fc1c9',
        lines: [
          'A single city-wide AQI number does not tell you which road is cleaner right now.',
          'ALive combines monitors, satellite data, and wind to map it street by street.',
        ],
        afterLines: ['All three sensors are up. The cleaner route is clear now.'],
      },
      {
        id: 'hackathon-judge', name: 'Judge', role: 'competition judge', position: [6.1, 0, -3.9], color: '#655044', accent: '#6fa58a',
        lines: [
          'ALive started at a competition and kept going — 30+ users and checked at seven new locations.',
          'The updated model is twice as accurate as the first version.',
        ],
        afterLines: ['Head through the gate to Sign-Flow.'],
      },
    ],
  },
  {
    id: 'signflow',
    index: 4,
    title: 'Sign-Flow',
    kicker: 'Hand-sign computer control',
    cinema: 'Type and control a computer with hand signs — 92.1% accuracy on unseen testers and zero wrong words across 1,200 outputs.',
    place: 'Sign plaza',
    year: 'Oct 2026',
    accent: '#d07a5a',
    ground: '#9dbf88',
    sky: '#eadbc7',
    fog: '#eadbc7',
    brief:
      'Sign-Flow lets people type and control a computer using hand signs, including custom signs they teach the system themselves.',
    objective: 'Match the three hand signs to their actions at the table.',
    completionLine: 'All three signs matched. The gate to Ent is open.',
    mechanic: 'sign-match',
    requiredFlags: [],
    links: [
      { label: 'Sign-Flow', href: 'https://signflow-landing.vercel.app' },
      { label: 'Demo', href: 'https://govinda-demos.vercel.app/sign-flow' },
    ],
    facts: [
      'Tested on five people the system had never seen: 92.1% sign recognition accuracy.',
      'Zero wrong words across 1,200 outputs.',
      'Built for a competition and lets users teach their own custom signs.',
    ],
    interactions: [
      {
        id: 'signflow-mechanic', kind: 'mechanic', title: 'Hand-sign table', prompt: 'Match the signs', mechanic: 'sign-match',
        body: ['Three hand signs on the table. Match each sign to its computer action.'], position: [0.2, 0.8, -3.4],
      },
      {
        id: 'sign-camera', kind: 'memory', title: 'Camera stand', prompt: 'Inspect the camera',
        body: ['Tracks hand landmarks from a regular webcam and lets users record their own signs.'], position: [-6.8, 1.1, 0.8],
      },
      {
        id: 'sign-typewriter', kind: 'memory', title: 'Typed output', prompt: 'Read the output',
        body: ['Zero wrong words across 1,200 outputs during testing.'], position: [6.8, 1.0, 0.6],
      },
    ],
    characters: [
      {
        id: 'signer', name: 'Signer', role: 'accessibility tester', position: [4.2, 0, 4.1], color: '#675246', accent: '#d07a5a',
        lines: [
          'Voice interfaces do not work for everyone.',
          'Sign-Flow lets you type and control the computer with hand signs, including signs you teach it yourself.',
        ],
        afterLines: ['All three signs matched. Next stop is Ent.'],
      },
      {
        id: 'sign-tester', name: 'Tester', role: 'unseen tester', position: [-4.5, 0, 4.5], color: '#3f5265', accent: '#e8d6b8',
        lines: [
          'Tested on five people the system had never seen before — 92.1% accuracy and zero wrong words across 1,200 outputs.',
        ],
        afterLines: ['Head through the gate to Ent.'],
      },
    ],
  },
  {
    id: 'ent',
    index: 5,
    title: 'Ent & Model Runtime Router',
    kicker: 'Running one large model across machines',
    cinema: 'Splits a 35B Qwen model across four machines and reached 212.7 tokens a second on two GPUs.',
    place: 'Compute room',
    year: '2026',
    accent: '#5f86a8',
    ground: '#9fc07e',
    sky: '#d4e5ea',
    fog: '#d4e5ea',
    brief:
      'Ent splits one large AI model across several computers. A 35B Qwen model ran across four machines and reached 212.7 tokens a second on two graphics cards.',
    objective: 'Split the model across the four machines at the bench.',
    completionLine: 'All four machines balanced. The gate to AETHER is open.',
    mechanic: 'shard-balance',
    requiredFlags: [],
    links: [
      { label: 'Ent', href: 'https://ent-01.vercel.app' },
      { label: 'Model Runtime Router', href: 'https://model-router-01.vercel.app' },
    ],
    facts: [
      'First run: 27B model split across four laptops over regular Wi-Fi.',
      'Latest run: 35B Qwen model across four Linux and Windows machines, including a Windows PC with no GPU.',
      'Reached 212.7 tokens/s on two GPUs, held 204.8 tokens/s for a full minute, with 120/120 matching answers.',
      'Model Runtime Router cut GPU memory use by 53.7% in the best run on two T4 GPUs.',
    ],
    interactions: [
      {
        id: 'ent-mechanic', kind: 'mechanic', title: 'Distributed model bench', prompt: 'Balance the model', mechanic: 'shard-balance',
        body: ['Four machines ready. Split the model layers so each machine handles what it can fit.'], position: [0.1, 0.9, -3.5],
      },
      {
        id: 'router-rack', kind: 'memory', title: 'Runtime router rack', prompt: 'Inspect the router',
        body: ['Model Runtime Router loads only the active parts of a model, cutting GPU memory by up to 53.7% on two T4 GPUs.'], position: [-7.1, 1.0, 0.2],
      },
      {
        id: 'consensus-panel', kind: 'memory', title: 'Verification panel', prompt: 'Check the answers',
        body: ['120 out of 120 outputs matched the single-machine reference run.'], position: [7.0, 1.0, 0.4],
      },
    ],
    characters: [
      {
        id: 'researcher', name: 'Engineer', role: 'systems note', position: [4.5, 0, 4.9], color: '#3f5265', accent: '#5f86a8',
        lines: [
          'Ent splits a 35B Qwen model across four Linux and Windows machines.',
          'On two GPUs it hit 212.7 tokens/s, held 204.8 for a full minute, and matched 120/120 answers.',
        ],
        afterLines: ['All four machines balanced. Next stop is AETHER.'],
      },
      {
        id: 'windows-helper', name: 'Windows PC', role: 'CPU-only node', position: [-4.6, 0, 4.7], color: '#4c5963', accent: '#c99c6e',
        lines: [
          'No graphics card in this machine — it still takes a slice of the 35B model over the network.',
        ],
        afterLines: ['Balanced. Head through the gate to AETHER.'],
      },
    ],
  },
  {
    id: 'aether',
    index: 6,
    title: 'AETHER',
    kicker: 'Video to physics simulation',
    cinema: 'Turns a video of a moving machine into a simulation with no markers or extra sensors.',
    place: 'AETHER motion lab',
    year: '2026 prototype',
    accent: '#c98b4b',
    ground: '#a6be7b',
    sky: '#f0e3ca',
    fog: '#f0e3ca',
    brief:
      'AETHER turns a video of a moving machine into a simulation. It works out how the machine moves from the video alone, with no markers on the machine and no extra sensors.',
    objective: 'Check the three stations: the camera rig, the test arm, and the simulation desk.',
    completionLine: 'All three AETHER stations checked. The gate to Co-Agent is open.',
    requiredFlags: ['aether-camera', 'aether-arm', 'aether-sim'],
    links: [
      { label: 'AETHER', href: 'https://aether-physics.vercel.app/' },
      { label: 'Demo', href: 'https://govinda-demos.vercel.app/aether' },
    ],
    facts: [
      'Turns a video of a moving machine into a simulation with no markers or extra sensors.',
      'Early prototype tested on rendered video across four test motions.',
      'All four test motions came within 11% of the real numbers; the best case was 1.4%.',
    ],
    interactions: [
      {
        id: 'aether-camera', kind: 'sensor', title: 'Video camera rig', prompt: 'Check the camera', flag: 'aether-camera',
        body: ['Records the moving machine as plain video — no markers stuck to the parts and no extra sensors.'], position: [-2.85, 1.15, -2.1],
      },
      {
        id: 'aether-arm', kind: 'sensor', title: 'Moving test arm', prompt: 'Track the motion', flag: 'aether-arm',
        body: ['AETHER tracks how each part swings and recovers the physical motion directly from the video frames.'], position: [0, 1.05, -2.5],
      },
      {
        id: 'aether-sim', kind: 'sensor', title: 'Simulation desk', prompt: 'Check the simulation', flag: 'aether-sim',
        body: ['Rebuilds the machine as a runnable simulation. Across four rendered test motions, results stayed within 11% of the real numbers, with 1.4% in the best case.'], position: [2.9, 1.05, -2.65],
      },
      {
        id: 'aether-markers', kind: 'memory', title: 'No-markers board', prompt: 'Read the board',
        body: ['Works from video alone — no motion-capture dots, no attached IMUs, no extra hardware.'], position: [-6.8, 1.0, 0.4],
      },
      {
        id: 'aether-results', kind: 'memory', title: 'Benchmark board', prompt: 'Read the results',
        body: ['Early prototype tested on rendered video: within 11% across all four test motions, 1.4% best case.'], position: [6.8, 1.0, 0.4],
      },
    ],
    characters: [
      {
        id: 'aether-engineer', name: 'Test engineer', role: 'lab note', position: [4.6, 0, 4.4], color: '#675246', accent: '#c98b4b',
        lines: [
          'AETHER takes a video of a moving machine and turns it into a simulation.',
          'Check the camera, the test arm, and the simulation desk to see how it runs.',
        ],
        afterLines: ['All three stations checked. Co-Agent Studio is right ahead.'],
      },
      {
        id: 'aether-student', name: 'Robotics student', role: 'tester', position: [-4.6, 0, 4.4], color: '#3f5265', accent: '#e8d6b8',
        lines: [
          'No markers on the machine and no extra sensors.',
          'On four rendered test motions, every estimate landed within 11% of the real numbers — 1.4% in the best case.',
        ],
        afterLines: ['The gate to Co-Agent is open.'],
      },
    ],
  },
  {
    id: 'coagent',
    index: 7,
    title: 'The market floor',
    kicker: 'Co-Agent and team intelligence',
    cinema: 'Noise moved fast. Evidence had to move faster, without losing the team’s voice.',
    place: 'Co-Agent studio',
    year: 'private beta',
    accent: '#8a6fb0',
    ground: '#a3c482',
    sky: '#e5d8c6',
    fog: '#e5d8c6',
    brief:
      'Co-Agent reads what is new in a field and drafts LinkedIn posts in a team’s voice. It is invite-only, with ten seats sold to one team as a team plan and three people using it so far.',
    objective: 'Choose evidence, then shape the post: what changed, why it matters, what it means.',
    completionLine: 'The post is boxed, sourced, and ready for review.',
    mechanic: 'evidence-post',
    requiredFlags: [],
    links: [
      { label: 'Co-Agent', href: 'https://co-agent-ai.vercel.app' },
      { label: 'Privacy', href: 'https://co-agent-ai.vercel.app/privacy' },
    ],
    facts: [
      'Co-Agent is an AI teammate that writes a team’s LinkedIn posts.',
      'It reads what is new in the field and drafts posts in the team’s voice.',
      'Ten seats were sold to one team as a team plan; three people are using it so far; it is invite-only.',
    ],
    interactions: [
      {
        id: 'coagent-mechanic', kind: 'mechanic', title: 'The evidence desk', prompt: 'Draft the post', mechanic: 'evidence-post',
        body: ['Evidence cards cover the desk. Pick the useful ones. Noise is not evidence.'], position: [0.1, 0.9, -3.6],
      },
      {
        id: 'team-wall', kind: 'memory', title: 'Team voice wall', prompt: 'Read the voice wall',
        body: ['A team voice is not a mascot. It is the difference between sounding informed and sounding generated.'], position: [-6.7, 1.1, 0.6],
      },
      {
        id: 'privacy-door', kind: 'memory', title: 'Privacy door', prompt: 'Inspect the door',
        body: ['Private work needs private boundaries. Invitation, encryption, and clear deletion are part of the product.'], position: [6.9, 1.1, 0.4],
      },
    ],
    characters: [
      {
        id: 'client-member', name: 'Client team member', role: 'customer archetype', position: [4.9, 0, 4.7], color: '#675246', accent: '#8a6fb0',
        lines: [
          'We do not need louder posts.',
          'We need to know what changed in our market, and we need to say it in our own voice before the moment passes.',
        ],
        afterLines: ['This draft is ready for review. That is the right place for it.'],
      },
      {
        id: 'market-analyst', name: 'Market analyst', role: 'research archetype', position: [-4.8, 0, 4.4], color: '#3e4f68', accent: '#e8d6b8',
        lines: [
          'The internet is full of movement.',
          'The work is deciding which movement is evidence and which is noise.',
        ],
        afterLines: ['The useful evidence is in the draft.'],
      },
    ],
  },
  {
    id: 'workshop',
    index: 8,
    title: 'School workshops',
    kicker: 'Teaching and AI workflows',
    cinema: 'Hands-on AI workshops for school students in tier-2 and tier-3 cities across India.',
    place: 'Classroom',
    year: 'ongoing',
    accent: '#d9825b',
    ground: '#a2c27c',
    sky: '#f2e2c8',
    fog: '#f2e2c8',
    brief:
      'Govinda runs AI workshops for school students in tier-2 and tier-3 cities in India, wrote Applied AI for Students, and builds AI workflows and automations.',
    objective: 'Answer three student questions in plain words.',
    completionLine: 'All three questions answered. You reached the end of the walkthrough.',
    mechanic: 'workshop-questions',
    requiredFlags: [],
    links: [
      { label: 'Portfolio', href: 'https://govinda-01.vercel.app' },
      { label: 'Applied AI for Students', href: 'https://govinda-01.vercel.app/Applied-AI-Students.pdf' },
      { label: 'Résumé', href: 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf' },
    ],
    facts: [
      'Runs AI workshops for school students in tier-2 and tier-3 cities in India.',
      'Wrote Applied AI for Students, a practical guide for students.',
      'Builds AI workflows and automations.',
    ],
    interactions: [
      {
        id: 'workshop-mechanic', kind: 'mechanic', title: 'Classroom questions', prompt: 'Answer the students', mechanic: 'workshop-questions',
        body: ['Three student questions waiting. Answer each one in plain words.'], position: [0.0, 0.9, -3.6],
      },
      {
        id: 'student-book', kind: 'memory', title: 'Applied AI for Students', prompt: 'Open the book',
        body: ['Applied AI for Students — a practical book Govinda wrote for school and college students.'], position: [-6.8, 0.9, 1.0],
      },
      {
        id: 'horizon-window', kind: 'memory', title: 'Open links', prompt: 'Check the window',
        body: ['Open the journal anytime for direct links to the portfolio, résumé, GitHub, and every live demo.'], position: [6.8, 1.2, 0.7],
      },
    ],
    characters: [
      {
        id: 'workshop-student-a', name: 'Student A', role: 'workshop student', position: [-1.1, 0, -5.2], scale: 0.78, color: '#435d78', accent: '#d9825b',
        lines: [
          'When you say AI, is it something I can actually use today?',
          'Explain it in plain words.',
        ],
        afterLines: ['Makes sense now. Thanks.'],
      },
      {
        id: 'workshop-student-b', name: 'Student B', role: 'workshop student', position: [1.1, 0, -5.2], scale: 0.78, color: '#604f42', accent: '#9fbf78',
        lines: [
          'How do you get started building projects from a smaller city?',
          'What is the first step?',
        ],
        afterLines: ['Good to know — start with one small project and put it online.'],
      },
      {
        id: 'future-echo', name: 'Govinda’s note', role: 'closing note', position: [2.2, 0, -8.2], color: '#3b3330', accent: '#8a6fb0',
        lines: [
          'Thanks for walking through the projects.',
          'Open the journal for links to the portfolio, résumé, GitHub, and live demos.',
        ],
        afterLines: ['All stops complete. Feel free to walk back or jump to any stop from the journal.'],
      },
    ],
  },
]

export const CHAPTER_ORDER = CHAPTERS.map((c) => c.id)
