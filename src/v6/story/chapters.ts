export type ChapterId =
  | 'origin'
  | 'iit'
  | 'weekend'
  | 'alive'
  | 'signflow'
  | 'ent'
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
    title: 'First light',
    kicker: 'A beginning, told as a memory',
    cinema: 'Before there was proof, there was a lamp that answered.',
    place: 'Origin courtyard',
    year: 'before the work had a name',
    accent: '#d9825b',
    ground: '#9fbf78',
    sky: '#f1dfbf',
    fog: '#f1dfbf',
    brief:
      'A quiet courtyard stands for the beginning. The game does not invent family history or private events. It begins with the first safe metaphor: a lamp, a notebook, and a screen waiting to be understood.',
    objective: 'Wake the three lamps, then listen to the younger echo.',
    completionLine: 'The first lamp stays lit behind you.',
    requiredFlags: ['origin-lamp-0', 'origin-lamp-1', 'origin-lamp-2', 'origin-echo-heard'],
    links: [
      { label: 'Portfolio', href: 'https://govinda-01.vercel.app' },
      { label: 'Résumé', href: 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf' },
    ],
    facts: [
      'This chapter is symbolic and does not claim a private biographical event.',
      'The portfolio and résumé are public sources linked from the chapter gate.',
    ],
    interactions: [
      {
        id: 'origin-lamp-0', kind: 'lamp', title: 'The lamp by the door', prompt: 'Wake the lamp', flag: 'origin-lamp-0',
        body: ['The lamp answers with a small warm click. Not magic. Just a complete circuit.'], position: [-6.45, 0.42, 4.2],
      },
      {
        id: 'origin-lamp-1', kind: 'lamp', title: 'The lamp by the notebook', prompt: 'Wake the lamp', flag: 'origin-lamp-1',
        body: ['A second pool of light opens over the page.'], position: [-4.6, 0.42, 2.45],
      },
      {
        id: 'origin-lamp-2', kind: 'lamp', title: 'The lamp by the screen', prompt: 'Wake the lamp', flag: 'origin-lamp-2',
        body: ['The screen glows faintly, waiting for a question.'], position: [-2.75, 0.42, 0.65],
      },
      {
        id: 'origin-notebook', kind: 'memory', title: 'A plain notebook', prompt: 'Read the notebook',
        body: [
          'The pages are empty except for one line: build something another person can open.',
          'That line is not a claim about childhood. It is the rule the rest of the journey tests.',
        ], position: [-7.15, 0.98, -0.85],
      },
      {
        id: 'origin-screen', kind: 'memory', title: 'The first screen', prompt: 'Touch the screen',
        body: [
          'The screen does not care who made it. It only answers when the work is real.',
          'That is the first rule of this world.',
        ], position: [6.9, 1.15, -4.2],
      },
    ],
    characters: [
      {
        id: 'younger-echo', name: 'Younger echo', role: 'a symbolic younger self', position: [-2.3, 0, 5.1], color: '#3b3330', accent: '#f3e9da',
        lines: [
          'I do not know what a system is yet.',
          'I only know that some things feel alive when they answer back.',
          'If you want to begin, begin small. Make one real thing. Then make it easier for someone else to use.',
        ],
        afterLines: ['The lamps are lit. The path forward is open.'],
      },
      {
        id: 'teacher-echo', name: 'Teacher echo', role: 'a symbolic guide', position: [8.2, 0, -6.2], color: '#5c5148', accent: '#d9825b',
        lines: [
          'A tool is finished when another person can use it without you standing beside them.',
          'Remember that when the work becomes larger.',
        ],
        afterLines: ['Carry the small light forward.'],
      },
    ],
  },
  {
    id: 'iit',
    index: 1,
    title: 'The campus years',
    kicker: 'Computer Science and Data Analytics',
    cinema: 'The campus taught how much weight an idea could carry before it turned confusing.',
    place: 'IIT Patna',
    year: 'the public foundation',
    accent: '#6f9a55',
    ground: '#8fb36b',
    sky: '#dcebdd',
    fog: '#dcebdd',
    brief:
      'At IIT Patna, Govinda studies Computer Science and Data Analytics. The public record is simple: he builds software and ML systems, and he loves sharing what he learns.',
    objective: 'Find the three campus artifacts: the notebook, the terminal, and the lecture bench.',
    completionLine: 'The campus path opens into the weekend workshop.',
    requiredFlags: ['iit-artifact-0', 'iit-artifact-1', 'iit-artifact-2'],
    links: [
      { label: 'Résumé', href: 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf' },
      { label: 'GitHub', href: 'https://github.com/GC-WORK11' },
    ],
    facts: [
      'Govinda studies BS Computer Science and Data Analytics at IIT Patna.',
      'The public résumé says he builds software and ML systems and loves sharing what he learns.',
    ],
    interactions: [
      {
        id: 'iit-artifact-0', kind: 'artifact', title: 'A systems notebook', prompt: 'Open the notebook', flag: 'iit-artifact-0',
        body: ['Diagrams sit beside product notes. The margin asks the same question twice: who will use this?'], position: [-7.5, 0.7, 4.8],
      },
      {
        id: 'iit-artifact-1', kind: 'artifact', title: 'A small terminal', prompt: 'Run the terminal', flag: 'iit-artifact-1',
        body: ['The terminal prints no score. It prints a path: build, measure, simplify, ship.'], position: [2.8, 0.9, -5.5],
      },
      {
        id: 'iit-artifact-2', kind: 'artifact', title: 'The lecture bench', prompt: 'Sit for a moment', flag: 'iit-artifact-2',
        body: ['The bench is ordinary. That matters. Big systems still begin as notes in ordinary rooms.'], position: [7.3, 0.55, 3.8],
      },
      {
        id: 'iit-map', kind: 'memory', title: 'A campus map', prompt: 'Read the map',
        body: ['The map does not mark the important places. Those appear only after someone builds something there.'], position: [-2.5, 1.0, 7.2],
      },
    ],
    characters: [
      {
        id: 'student', name: 'Student', role: 'campus student', position: [4.7, 0, 4.7], color: '#435d78', accent: '#e8d6b8',
        lines: [
          'You are not only collecting courses here.',
          'You are learning how much weight an idea can carry before it becomes confusing.',
          'Keep the work plain enough that another person can enter it.',
        ],
        afterLines: ['The workshop is ahead. The weekend builds are waiting.'],
      },
      {
        id: 'lab-partner', name: 'Lab partner', role: 'student builder', position: [-6.1, 0, -2.6], color: '#6c5b49', accent: '#9fbf78',
        lines: [
          'A clean demo is not the whole work.',
          'The real work is the part that still behaves when the demo is over.',
        ],
        afterLines: ['Three artifacts found. Good. Move toward the weekend desk.'],
      },
    ],
  },
  {
    id: 'weekend',
    index: 2,
    title: 'The weekend desk',
    kicker: 'Small products, shipped online',
    cinema: 'Small products had to survive the first person who did not care how they were built.',
    place: 'Weekend workshop',
    year: 'the shipping habit',
    accent: '#e0a458',
    ground: '#b5c27a',
    sky: '#f3dfb8',
    fog: '#f3dfb8',
    brief:
      'Small web products became a training ground: CEO Hunt, Flow Pitch, Delegators Workbench and Doorway IDE, followed by tools like Chalk, Remote, Kairo and Wispr Wrap.',
    objective: 'Ship one weekend build in the right order: understand, design, build, measure, release.',
    completionLine: 'The desk is clean. The build is out in the world.',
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
      'Chalk is AI for teachers, students and parents, still in progress.',
      'Remote lets Govinda use his laptop coding agents from his phone.',
      'Kairo stops an AI agent from installing a risky package.',
    ],
    interactions: [
      {
        id: 'weekend-mechanic', kind: 'mechanic', title: 'The weekend build board', prompt: 'Ship the build', mechanic: 'build-order',
        body: ['Five cards wait on the desk. Put the work in the order that makes a product real.'], position: [0, 0.9, -3.8],
      },
      {
        id: 'doorway-screen', kind: 'memory', title: 'Doorway screen', prompt: 'Inspect Doorway',
        body: ['Several coding agents work in parallel. The important part is not the crowd. It is the review before merge.'], position: [-6.9, 1.2, -1.8],
      },
      {
        id: 'chalk-screen', kind: 'memory', title: 'Chalk screen', prompt: 'Inspect Chalk',
        body: ['School communication is already messy. Chalk tries to meet teachers, students and parents where they are.'], position: [6.6, 1.2, -1.9],
      },
      {
        id: 'remote-phone', kind: 'memory', title: 'Remote phone', prompt: 'Inspect Remote',
        body: ['The laptop does the work. The phone becomes the hand that reaches it.'], position: [-3.8, 0.9, 5.8],
      },
    ],
    characters: [
      {
        id: 'weekend-teammate', name: 'Teammate', role: 'builder archetype', position: [5.8, 0, 4.4], color: '#604f42', accent: '#e0a458',
        lines: [
          'A weekend product is small on purpose.',
          'It forces a hard question: can someone open this today and understand why it exists?',
          'If not, cut again.',
        ],
        afterLines: ['Shipped. Now the road bends toward Delhi.'],
      },
      {
        id: 'weekend-user', name: 'First user', role: 'product user archetype', position: [-5.5, 0, 4.9], color: '#3e4f68', accent: '#c99c6e',
        lines: [
          'I do not care how clever the stack is.',
          'Show me the thing that saves my time. Then I will care.',
        ],
        afterLines: ['The build is out. Watch what real use teaches.'],
      },
    ],
  },
  {
    id: 'alive',
    index: 3,
    title: 'The air you actually breathe',
    kicker: 'ALive in Delhi',
    cinema: 'The city average was a lie told kindly. One street needed its own breath.',
    place: 'Delhi street',
    year: 'Oct 2026',
    accent: '#6fa58a',
    ground: '#8fbf7a',
    sky: '#c8d5c6',
    fog: '#c8d5c6',
    brief:
      'ALive maps air quality street by street in Delhi and helps find the cleaner route. It was built for a competition using pollution monitors, satellite data and wind.',
    objective: 'Place three street sensors. Watch the smog thin as the map becomes local.',
    completionLine: 'The cleaner route is visible through the smoke.',
    requiredFlags: ['alive-sensor-0', 'alive-sensor-1', 'alive-sensor-2'],
    links: [
      { label: 'ALive', href: 'https://delhi-is-alive.vercel.app' },
      { label: 'Demo', href: 'https://govinda-demos.vercel.app/alive' },
    ],
    facts: [
      'ALive has 30+ real users and was checked at seven new places.',
      'The final résumé says the current version is 2× as accurate as before.',
      'ALive uses pollution monitors, satellite data and wind.',
    ],
    interactions: [
      {
        id: 'alive-sensor-0', kind: 'sensor', title: 'Sensor one: the crossing', prompt: 'Place the sensor', flag: 'alive-sensor-0',
        body: ['The first sensor wakes. A crossing is no longer just a crossing. It has a measurable breath.'], position: [-3.0, 0.85, 2.8],
      },
      {
        id: 'alive-sensor-1', kind: 'sensor', title: 'Sensor two: the market edge', prompt: 'Place the sensor', flag: 'alive-sensor-1',
        body: ['The second sensor joins. The street begins to separate itself from the city average.'], position: [2.0, 0.85, -6.8],
      },
      {
        id: 'alive-sensor-2', kind: 'sensor', title: 'Sensor three: the school lane', prompt: 'Place the sensor', flag: 'alive-sensor-2',
        body: ['The third sensor joins. A cleaner route appears, faint but real.'], position: [3.0, 0.85, 3.4],
      },
      {
        id: 'alive-map', kind: 'memory', title: 'Street air map', prompt: 'Read the map',
        body: ['The map does not ask where Delhi is polluted. It asks where you are standing, and which way is cleaner from here.'], position: [2.8, 1.0, 5.7],
      },
    ],
    characters: [
      {
        id: 'commuter', name: 'Commuter', role: 'Delhi commuter archetype', position: [-3.35, 0, 3.0], color: '#4c5963', accent: '#8fc1c9',
        lines: [
          'The city average never tells me what this corner feels like.',
          'If the map can see my street, then the map is useful.',
        ],
        afterLines: ['The route is clearer now. Walk carefully through the smoke.'],
      },
      {
        id: 'hackathon-judge', name: 'Hackathon judge', role: 'competition judge archetype', position: [6.1, 0, -3.9], color: '#655044', accent: '#6fa58a',
        lines: [
          'A competition demo is easy to admire for five minutes.',
          'The harder question is whether the data still helps a person after the judges leave.',
        ],
        afterLines: ['Street by street. That is the point.'],
      },
    ],
  },
  {
    id: 'signflow',
    index: 4,
    title: 'We sign with you',
    kicker: 'Sign-Flow and access',
    cinema: 'Voice was becoming the interface. Silence needed a way in.',
    place: 'Sign plaza',
    year: 'Oct 2026',
    accent: '#d07a5a',
    ground: '#9dbf88',
    sky: '#eadbc7',
    fog: '#eadbc7',
    brief:
      'Voice interfaces are becoming normal, but they do not work for everyone. Sign-Flow lets people type and control a computer through hand signs, including signs they teach the system themselves.',
    objective: 'Match the three signs to their actions.',
    completionLine: 'The signs hold their meaning. The computer is listening differently now.',
    mechanic: 'sign-match',
    requiredFlags: [],
    links: [
      { label: 'Sign-Flow', href: 'https://signflow-landing.vercel.app' },
      { label: 'Demo', href: 'https://govinda-demos.vercel.app/sign-flow' },
    ],
    facts: [
      'In testing with five people the system had never seen, it recognized 92.1% of signs correctly.',
      'It produced zero wrong words across 1,200 outputs.',
      'The project was built for a competition and lets users teach their own signs.',
    ],
    interactions: [
      {
        id: 'signflow-mechanic', kind: 'mechanic', title: 'The hand-sign table', prompt: 'Match the signs', mechanic: 'sign-match',
        body: ['Three signs wait on the table. Each one must mean exactly one action.'], position: [0.2, 0.8, -3.4],
      },
      {
        id: 'sign-camera', kind: 'memory', title: 'Phone camera stand', prompt: 'Inspect the camera',
        body: ['The camera sees points, not a person. The system learns the shape of the sign from those points.'], position: [-6.8, 1.1, 0.8],
      },
      {
        id: 'sign-typewriter', kind: 'memory', title: 'Typed output', prompt: 'Read the output',
        body: ['A wrong word is worse than no word. The output must be careful before it can be fast.'], position: [6.8, 1.0, 0.6],
      },
    ],
    characters: [
      {
        id: 'signer', name: 'Signer', role: 'accessibility user archetype', position: [4.2, 0, 4.1], color: '#675246', accent: '#d07a5a',
        lines: [
          'Voice tools are everywhere now.',
          'But what about people who cannot speak?',
          'Do not make us adapt to the machine again. Let the machine learn the sign.',
        ],
        afterLines: ['The signs are clear now. Carry that care forward.'],
      },
      {
        id: 'sign-tester', name: 'Tester', role: 'unseen-tester archetype', position: [-4.5, 0, 4.5], color: '#3f5265', accent: '#e8d6b8',
        lines: [
          'A demo can work for the builder and fail for everyone else.',
          'Test it on hands you have never seen.',
        ],
        afterLines: ['Recognition matters most when the hands are new.'],
      },
    ],
  },
  {
    id: 'ent',
    index: 5,
    title: 'One model, many machines',
    cinema: 'The model was too heavy for one machine. The work had to learn how to share itself.',
    kicker: 'Ent and the Model Runtime Router',
    place: 'Distributed compute yard',
    year: '2026 research',
    accent: '#5f86a8',
    ground: '#9fc07e',
    sky: '#d4e5ea',
    fog: '#d4e5ea',
    brief:
      'Ent splits one large AI model across several computers. In the latest résumé result, a 35B Qwen model ran across four machines and reached 212.7 tokens a second on two graphics cards.',
    objective: 'Balance the model parts across four ordinary machines.',
    completionLine: 'The machines answer together. No single computer had to carry the whole weight.',
    mechanic: 'shard-balance',
    requiredFlags: [],
    links: [
      { label: 'Ent', href: 'https://ent-01.vercel.app' },
      { label: 'Model Runtime Router', href: 'https://model-router-01.vercel.app' },
    ],
    facts: [
      'First run: 27B parameter model on four laptops connected over normal Wi-Fi.',
      'Latest run: 35B Qwen model on four machines across Linux and Windows, including a Windows PC with no graphics card.',
      'Ent reached 212.7 tokens a second on two graphics cards, held 204.8 for a full minute, and produced 120/120 matching answers.',
      'Model Runtime Router used 53.7% less graphics memory in the best run on two T4 graphics cards.',
    ],
    interactions: [
      {
        id: 'ent-mechanic', kind: 'mechanic', title: 'The distributed model bench', prompt: 'Balance the model', mechanic: 'shard-balance',
        body: ['Four machines wait. The model is too large for one. Give each machine a part it can carry.'], position: [0.1, 0.9, -3.5],
      },
      {
        id: 'router-rack', kind: 'memory', title: 'Runtime router rack', prompt: 'Inspect the router',
        body: ['A model uses only part of itself at a time. The router keeps the working parts close instead of loading everything.'], position: [-7.1, 1.0, 0.2],
      },
      {
        id: 'consensus-panel', kind: 'memory', title: 'Matching answers panel', prompt: 'Check the answers',
        body: ['120 out of 120 answers matched. Speed matters only when the answer is still the same.'], position: [7.0, 1.0, 0.4],
      },
    ],
    characters: [
      {
        id: 'researcher', name: 'Researcher echo', role: 'technical reflection', position: [4.5, 0, 4.9], color: '#3f5265', accent: '#5f86a8',
        lines: [
          'One big model does not need one big machine.',
          'It needs honest measurement, careful transport, and machines that each carry only what they can hold.',
          'The result is not magic. It is engineering that can be checked.',
        ],
        afterLines: ['The fleet is balanced. The path toward the market floor is open.'],
      },
      {
        id: 'windows-helper', name: 'Windows helper', role: 'machine archetype', position: [-4.6, 0, 4.7], color: '#4c5963', accent: '#c99c6e',
        lines: [
          'I do not even have a graphics card.',
          'I can still carry part of the work if the system is honest about what I can do.',
        ],
        afterLines: ['Every machine has a part now.'],
      },
    ],
  },
  {
    id: 'coagent',
    index: 6,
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
    index: 7,
    title: 'The open classroom',
    kicker: 'Workshops and the road ahead',
    cinema: 'The final proof was not what he built. It was who could begin after him.',
    place: 'Tier-2 / Tier-3 classroom',
    year: 'what comes next',
    accent: '#d9825b',
    ground: '#a2c27c',
    sky: '#f2e2c8',
    fog: '#f2e2c8',
    brief:
      'Govinda gives workshops to school students in tier 2 and tier 3 cities in India. He loves showing them the AI world and explaining it, and he likes using AI workflows and creating more automations.',
    objective: 'Answer three student questions in plain words.',
    completionLine: 'The classroom door stays open. The horizon is not an ending.',
    mechanic: 'workshop-questions',
    requiredFlags: [],
    links: [
      { label: 'Portfolio', href: 'https://govinda-01.vercel.app' },
      { label: 'Applied AI for Students', href: 'https://govinda-01.vercel.app/Applied-AI-Students.pdf' },
      { label: 'Résumé', href: 'https://govinda-01.vercel.app/Govinda_Chauhan_Resume_Variant_B2.pdf' },
    ],
    facts: [
      'Govinda gives workshops to school students in tier 2 and tier 3 cities in India.',
      'He wrote Applied AI for Students, described in the final résumé as a book he wrote for students.',
      'He likes using AI workflows and creating more automations.',
    ],
    interactions: [
      {
        id: 'workshop-mechanic', kind: 'mechanic', title: 'The classroom questions', prompt: 'Answer the students', mechanic: 'workshop-questions',
        body: ['Three students wait with three questions. Plain words only.'], position: [0.0, 0.9, -3.6],
      },
      {
        id: 'student-book', kind: 'memory', title: 'Applied AI for Students', prompt: 'Open the book',
        body: ['A book for students. Not a trophy. A tool someone can carry.'], position: [-6.8, 0.9, 1.0],
      },
      {
        id: 'horizon-window', kind: 'memory', title: 'The horizon window', prompt: 'Look ahead',
        body: ['The window does not show a finish line. It shows more people who could use the work.'], position: [6.8, 1.2, 0.7],
      },
    ],
    characters: [
      {
        id: 'workshop-student-a', name: 'Student A', role: 'workshop student archetype', position: [-1.1, 0, -5.2], scale: 0.78, color: '#435d78', accent: '#d9825b',
        lines: [
          'When you say AI, do you mean a robot, or a tool I can use today?',
          'Tell me in words I can repeat at home.',
        ],
        afterLines: ['That answer was plain enough to carry.'],
      },
      {
        id: 'workshop-student-b', name: 'Student B', role: 'workshop student archetype', position: [1.1, 0, -5.2], scale: 0.78, color: '#604f42', accent: '#9fbf78',
        lines: [
          'Can someone from a small city build this kind of thing too?',
          'Do not answer with a slogan. Show me the first step.',
        ],
        afterLines: ['The first step is small enough to start.'],
      },
      {
        id: 'future-echo', name: 'Future echo', role: 'symbolic future self', position: [2.2, 0, -8.2], color: '#3b3330', accent: '#8a6fb0',
        lines: [
          'The work is not valuable because it is complex.',
          'It is valuable when it gives someone else a larger range of motion.',
          'Keep the door open.',
        ],
        afterLines: ['The horizon is ahead. Walk toward it when you are ready.'],
      },
    ],
  },
]

export const CHAPTER_ORDER = CHAPTERS.map((c) => c.id)
