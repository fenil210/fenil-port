// All copy for the site. A figure legend pairs each reference numeral drawn in
// the figure with the name of the part; both highlight each other on hover.

import type { FigureName } from './scenes';

export const links = {
  email: 'fenilramoliya2103@gmail.com',
  x: 'https://x.com/fenillramoliya',
  github: 'https://github.com/fenil210',
  linkedin: 'https://in.linkedin.com/in/fenilramoliya210',
  scholar: 'https://scholar.google.com/citations?user=WZt_Xe8AAAAJ&hl=en',
};

// the page's title and description, shared by the HTML head, the structured data and llms.txt
export const meta = {
  title: 'Fenil Ramoliya · Software Engineer, AI',
  description:
    'Fenil Ramoliya builds AI agents and the systems they run on. Software Engineer, AI at Cactus Communications, with 28 peer-reviewed papers.',
};

// shared by the structured data and llms.txt
export const bio =
  'Fenil Ramoliya is a Software Engineer, AI at Cactus Communications, working mostly on Paperpal. The work is AI agents and the systems they run on: harnesses and runtimes, tools and protocols, and the infrastructure under them. Fenil has a B.Tech in Computer Science and Engineering from Nirma University and 28 peer-reviewed papers.';

export const contact = {
  intro: 'Write if you are building with agents, running LLMs in production, or want to talk about research.',
  home: 'I’m on India Standard Time.',
};

export type Legend = [string, string][];

export const hero = {
  title: ['Fenil Ramoliya', 'likes watching things converge.'],
  lede:
    'I build AI agents and the systems they run on. That includes runtimes that can resume interrupted work, the tools agents call, and the infrastructure that keeps them fast, affordable and reliable in production. I work at Cactus Communications, mostly on Paperpal, after starting out in academic research.',
};

export interface System {
  id: string;
  fig: FigureName;
  figNo: string;
  legend: Legend;
  name: string;
  short: string;
  question: string;
  answer: string;
  details: string[];
  body: string;
  inside: string[];
  stack: string;
}

export const systems: System[] = [
  {
    id: 'runtime',
    short: 'Agent runtimes',
    question: 'What happens when you close the tab?',
    answer: 'A researcher can start a task, leave for lunch and come back to the result. I worked on the runtime that keeps the agent running independently of the browser. If it needs approval, it saves its place. A different worker can pick up from that exact step.',
    details: [
      'The supervisor builds a plan, gives each agent a scoped set of tools and decides which context to load, compress or discard.',
      'A worker checkpoints every step, including requests for approval. The streaming API can disconnect without losing that state.',
      'Agents run analysis code and generate files in a sandbox.',
    ],
    fig: 'runtime',
    figNo: '2',
    name: 'Agent harnesses and runtimes',
    body:
      'The harness decides what the model sees, which tools it may use, where its state lives, and what happens when a run stops for an approval and resumes an hour later on another machine. I have worked on that layer for assistants that carry multi-step work through to the end, from proof of concept to a phased production rollout.',
    inside: [
      'Planning and delegation: a supervisor breaks work into steps and hands them to sub-agents, each with scoped context and tools.',
      'Each step is checkpointed so a run can resume after interruptions, crashes and deploys.',
      'Human approval modelled as a state of the run, not an instruction in a prompt.',
      'Context engineering: what to load, what to compact and what to drop as a run grows.',
      'Streaming APIs kept apart from the workers that do the long tasks.',
      'Sandboxed code execution for analysis and generated files.',
    ],
    stack: 'LangGraph, Deep Agents, FastAPI, Postgres',
    legend: [
      ['60', 'Context'],
      ['61', 'Plan'],
      ['62', 'Supervisor'],
      ['64', 'Sub-agents'],
      ['66', 'Streamed output'],
      ['68', 'Sandbox'],
      ['69', 'Checkpoints'],
    ],
  },
  {
    id: 'fan-out',
    short: 'Multi-agent systems',
    question: 'When should one agent ask for help?',
    answer: 'A single manuscript can need several kinds of review. I worked on an orchestrator that sends independent questions to specialist agents in parallel, checks their answers against a schema and brings the results back together.',
    details: [
      'Each specialist gets its own model and context budget. The slowest specialist sets the pace for the group.',
      'The orchestrator validates typed results before passing them downstream.',
      'Traces connect each tool call to its agent. We put reusable instructions first and account for cache discounts when measuring cost.',
    ],
    fig: 'fanout',
    figNo: '3',
    name: 'Multi-agent architecture',
    body:
      'I worked on a system that assigns different kinds of judgement to specialist agents. One orchestrator runs them concurrently and combines their typed results. The work covered what each agent can see, how to validate its output, which model fits each role, and how to budget cost and latency across a run.',
    inside: [
      'Fan-out and fan-in under one orchestrator, so a run takes as long as its slowest specialist, not the sum of all of them.',
      'Typed, validated contracts between agents. Nothing downstream parses prose.',
      'Model routing per role, sized to the job instead of the largest model everywhere.',
      'Cache-aware prompt layout, with cost accounting that counts cache discounts.',
      'Tracing across every agent and tool call in a run.',
    ],
    stack: 'Async Python, Pydantic, structured outputs, Langfuse',
    legend: [
      ['70', 'Input'],
      ['72', 'Orchestrator'],
      ['74', 'Specialist agents'],
      ['76', 'Structured output'],
    ],
  },
  {
    id: 'mcp',
    short: 'MCP servers',
    question: 'How does a chat assistant work with a large file?',
    answer: 'I helped build MCP servers for the OpenAI and Anthropic marketplaces. Files travel straight to storage. The assistant gets a handle to the job, checks on its progress and shows the result inside the conversation.',
    details: [
      'The server verifies each OAuth token with the identity provider and issues presigned upload URLs.',
      'A small set of tools lets the model start a job and check its status while it runs.',
      'Interactive results inherit the host app’s theme.',
    ],
    fig: 'protocol',
    figNo: '4',
    name: 'MCP servers',
    body:
      'I worked on Model Context Protocol servers for AI assistants, published on the Anthropic and OpenAI app marketplaces. The servers handle user identity, large files, and jobs that take minutes to finish.',
    inside: [
      'A small, deliberate tool surface, designed around how models actually call tools.',
      'Large files go straight to object storage through presigned URLs, never through the model.',
      'Results rendered as interactive UI resources that follow the host’s theme.',
      'OAuth 2.0, with every token verified against an identity provider.',
      'Asynchronous jobs for long-running tools, with a status the model can poll.',
    ],
    stack: 'TypeScript, MCP SDK, OAuth 2.0, React',
    legend: [
      ['80', 'Assistant'],
      ['81', 'Authenticated connection'],
      ['82', 'Server'],
      ['84', 'Tools'],
      ['86', 'UI resource'],
      ['88', 'Job status'],
    ],
  },
  {
    id: 'batch',
    short: 'Batch pipelines',
    question: 'What if a job fails halfway through?',
    answer: 'I worked on pipelines that score, label or extract data from thousands of items. Workers record each result with its rationale. When a run fails, we can retry just the unfinished items and still inspect every decision.',
    details: [
      'An API accepts the job and stores the inputs and results in object storage.',
      'The queue depth determines how many worker containers to run. Between batches that number falls to zero.',
      'A larger model handles difficult judgements. A smaller one handles routine cases and retries.',
    ],
    fig: 'batch',
    figNo: '5',
    name: 'Batch LLM pipelines',
    body:
      'Not every model call has a person waiting on it. I’ve worked on batch pipelines that score, label or extract data from thousands of items in one run.',
    inside: [
      'Jobs submitted through an API, with inputs and results kept in object storage.',
      'A queue feeding containerised workers that scale with its depth, and to zero between runs.',
      'A larger model where judgement matters, a smaller one for retries and easy cases.',
      'Per-item checkpoints, so an interrupted run resumes instead of starting over.',
      'A written rationale with every output, so any result can be checked.',
    ],
    stack: 'Python, AWS, queues, containers',
    legend: [
      ['90', 'Input batch'],
      ['92', 'Queue'],
      ['94', 'Workers'],
      ['96', 'Outputs with rationale'],
      ['98', 'Checkpoints'],
    ],
  },
  {
    id: 'platform',
    short: 'Model platform',
    question: 'How do you switch models without rewriting every app?',
    answer: 'I worked on a shared API for text and image models that handles about 1.2 million requests a day. Teams can shift a small share of traffic to a new model, measure it and roll back from one place. It supports streaming, synchronous, asynchronous and batch requests.',
    details: [
      'The API routes requests to both proprietary models and models we serve in-house.',
      'We put stable instructions first and check cache hits on each request. Work that can wait goes through the batch API.',
      'Workload identity, rate limits and concurrency controls let the gateway queue bursts of traffic.',
    ],
    fig: 'gateway',
    figNo: '6',
    name: 'Model platform',
    body:
      'One interface for proprietary models and smaller or fine-tuned models served in-house. The platform supports text and image workloads through synchronous, asynchronous, streaming and batch APIs. Teams manage configuration, fallbacks and staged rollouts in one place. The platform handles about 1.2 million requests on an average day.',
    inside: [
      'Caching audited per request, because a cache that looks enabled is not the same as one that hits.',
      'Prompts ordered so the stable, cacheable part always comes first.',
      'Batch APIs for work that can wait, real time only where someone is waiting.',
      'Throughput work: workload identity, rate limits, and concurrency that queues bursts instead of failing them.',
    ],
    stack: 'Python, AWS Bedrock, Google Cloud Vertex AI',
    legend: [
      ['100', 'Gateway'],
      ['102', 'Prompt cache'],
      ['104', 'Frontier and in-house models'],
      ['106', 'Fallback'],
      ['108', 'Rollout split'],
    ],
  },
];

export const projects = [
  {
    name: 'Writing Gym',
    text: 'Teaches a coding agent your technical writing taste. You score one sentence from 1 to 4, then check what the agent thinks it learned on fresh sentences it wrote. Local, over a shell command or MCP.',
    year: '2026',
    href: 'https://github.com/fenil210/writing-gym',
  },
  {
    name: 'roadtest',
    text: 'Tests an AI agent before release against an HTTP endpoint, a Python function or a command. Write scenarios in YAML and check results with code and a judge model. A failed gate fails CI. Available on PyPI.',
    year: '2026',
    href: 'https://github.com/fenil210/roadtest',
  },
  {
    name: 'Whorl',
    text: 'Convert files offline by dragging them to the Mac menu bar and choosing a format. Whorl has its own DOCX reader and writer, uses PDFKit and Vision OCR, and has 133 tests.',
    year: '2026',
    href: 'https://github.com/fenil210-cactus/whorl',
  },
  {
    name: 'Refill',
    text: 'Turns Codex and Claude Code usage-limit resets into Apple Reminders, so your Mac, iPhone and Watch tell you when you can work again.',
    year: '2026',
    href: 'https://github.com/fenil210-cactus/refill',
  },
  {
    name: 'mcp-doctor',
    text: 'Runs local diagnostics for MCP servers and coding-agent plugin setups. Install it from PyPI as agent-plugin-diagnostics.',
    year: '2026',
    href: 'https://github.com/fenil210/mcp-doctor',
  },
  {
    name: 'pocket-skills',
    text: 'Agent Skills for Claude Code, Codex and other coding agents: maintainable changes, writing and auditing tests, pruning test suites, and building a portfolio site.',
    year: '2026',
    href: 'https://github.com/fenil210/pocket-skills',
  },
  {
    name: 'MemoraAI',
    text: 'Graph-native long-term memory for agents: entity extraction, temporal context and graph retrieval on Neo4j.',
    year: '2025',
    href: 'https://github.com/fenil210/MemoraAI',
  },
  {
    name: 'Database-MCP',
    text: 'An MCP server that connects any SQL database to an agent, with schema inspection and read-only queries.',
    year: '2025',
    href: 'https://github.com/fenil210/Database-MCP',
  },
  {
    name: 'IntelliMarket',
    text: 'Multi-agent equity research, with financial, technical and market analysts working the same question.',
    year: '2025',
    href: 'https://github.com/fenil210/IntelliMarket',
  },
  {
    name: 'AiReS',
    text: 'Chat with scientific documents across PDF, DOCX, PPTX and LaTeX. Overall first prize at MINeD’24.',
    year: '2024',
    href: 'https://github.com/fenil210/AiReS',
  },
];

type Theme = 'private' | 'explainable' | 'secure' | 'applied';

export const themes: { id: Theme; name: string }[] = [
  { id: 'private', name: 'Federated learning and privacy' },
  { id: 'explainable', name: 'Explainable AI' },
  { id: 'secure', name: 'Security for connected systems' },
  { id: 'applied', name: 'Applied and efficient deep learning' },
];

export const years = [2023, 2024, 2025, 2026];

/* every peer-reviewed paper, in the CV's order and numbering (J journal, C conference).
   j = journal article, first = first author, au = authors as in the CV, at = volume and pages,
   vf = the venue's full name, c = Google Scholar citations at citedOn (omitted when unverified) */
export interface Paper {
  id: string; t: string; v: string; y: number; th: Theme; j?: true; first?: true;
  au: string; at: string; vf: string; doi: string; c?: number;
}
export const citedOn = '2026-11-29';
export const papers: Paper[] = [
  { id: 'J1', t: 'HyDiT: Heterogeneous Multi-Teacher Knowledge Distillation for Compressing Vision Transformers in Autonomous Electric Vehicles', v: 'Journal of Circuits, Systems and Computers', y: 2026, th: 'applied', j: true, au: 'M. Patel, N. Patel, F. Ramoliya, R. Gupta, N. Jadav, S. Tanwar, M. Li, W. Hong', at: '2646002', vf: 'Journal of Circuits, Systems and Computers', doi: '10.1142/s0218126626460023' },
  { id: 'J2', t: 'F-Transformer: a federated transformer for efficient and privacy-preserving sequence generation', v: 'Scientific Reports', y: 2026, th: 'private', j: true, au: 'N. Patel, S. Brahmbhatt, F. Ramoliya, O. Vyas, A. Nair, T. Vyas, N. Jadav, S. Tanwar, A. Alabdultif', at: '16, 14093', vf: 'Scientific Reports', doi: '10.1038/s41598-026-40881-0', c: 23 },
  { id: 'J3', t: 'MetaPrism: Intelligent Personalized Engagement Policy for User’s Security and Privacy in Metaverse Environment', v: 'Security and Privacy', y: 2025, th: 'secure', j: true, au: 'A. Gupta, P. Patel, K. Darji, F. Ramoliya, R. Gupta, S. Tanwar, K. Khajuria, D. Garg', at: '8(2), e70009', vf: 'Security and Privacy', doi: '10.1002/spy2.70009', c: 1 },
  { id: 'J4', t: 'Blockchain-assisted healthcare insurance fraud detection framework using ensemble learning', v: 'Computers and Electrical Engineering', y: 2025, th: 'secure', j: true, au: 'K. Kapadiya, F. Ramoliya, K. Gohil, U. Patel, R. Gupta, S. Tanwar, J. Rodrigues, F. Alqahtani, A. Tolba', at: '122, 109898', vf: 'Computers and Electrical Engineering', doi: '10.1016/j.compeleceng.2024.109898', c: 58 },
  { id: 'J5', t: 'Explainable AI for gastrointestinal disease diagnosis in telesurgery Healthcare 4.0', v: 'Computers and Electrical Engineering', y: 2024, th: 'explainable', j: true, au: 'M. Patel, K. Gohil, A. Gohil, F. Ramoliya, R. Gupta, S. Tanwar, Z. Polkowski, F. Alqahtani, A. Tolba', at: '118, 109414', vf: 'Computers and Electrical Engineering', doi: '10.1016/j.compeleceng.2024.109414', c: 26 },
  { id: 'J6', t: 'ML-Based Energy Consumption and Distribution Framework Analysis for EVs and Charging Stations in Smart Grid Environment', v: 'IEEE Access', y: 2024, th: 'applied', j: true, first: true, au: 'F. Ramoliya, C. Trivedi, K. Darji, R. Kakkar, R. Gupta, S. Tanwar, Z. Polkowski, F. Alqahtani, A. Tolba', at: '12, 23319–23337', vf: 'IEEE Access', doi: '10.1109/access.2024.3365080', c: 35 },
  { id: 'C1', t: 'Towards Privacy-Preserving and Explainable AI for Parkinson’s Disease Diagnosis Using Federated Learning on MRI Data', v: 'Workshop on Intelligent Immersification in the Metaverse', y: 2025, th: 'private', au: 'S. Vaghsiya, R. Gupta, A. Abrol, N. Jain, F. Ramoliya, Z. Wang, S. Tanwar, A. Ng', at: '10–14', vf: 'Proceedings of the International Workshop on Intelligent Immersification in the Metaverse: AI-Driven Immersive Multimedia', doi: '10.1145/3728487.3759234' },
  { id: 'C2', t: 'Explainable Ensemble Learning-Based Robust Intrusion Detection Framework for Power Systems', v: 'IEEE R10-HTC', y: 2025, th: 'secure', au: 'A. Godhrawala, D. Patel, F. Ramoliya, S. Patel, L. Pathak, R. Gupta, S. Tanwar', at: '186–191', vf: 'IEEE 13th Region 10 Humanitarian Technology Conference (R10-HTC)', doi: '10.1109/r10-htc63995.2025.11394339' },
  { id: 'C3', t: 'AI-enabled Framework for Intrusion Detection in DNP3-Enabled Smart Critical Infrastructures', v: 'IEEE IPRIA', y: 2025, th: 'secure', au: 'D. Patel, J. Bhoye, F. Ramoliya, R. Gupta, S. Tanwar, H. Shahinzadeh, M. Bagheri', at: '1–6', vf: '7th International Conference on Pattern Recognition and Image Analysis (IPRIA)', doi: '10.1109/ipria68579.2025.11263596', c: 1 },
  { id: 'C4', t: 'Securing IoT-enabled Metaverse with Authentication and Threat Classification Framework Using DL', v: 'IEEE ISACC', y: 2025, th: 'secure', au: 'K. Darji, C. Trivedi, R. Gupta, F. Ramoliya, S. Tanwar, S. Agrawal', at: '104–109', vf: '3rd International Conference on Intelligent Systems, Advanced Computing and Communication (ISACC)', doi: '10.1109/isacc65211.2025.10969244', c: 1 },
  { id: 'C5', t: 'Hybrid Explainable DL Framework for Securing Smart Critical Infrastructure Using CNN-LSTM', v: 'IEEE IC3ECSBHI', y: 2025, th: 'secure', au: 'P. Patel, D. Shah, D. Shah, F. Ramoliya, R. Gupta, S. Tanwar', at: '598–604', vf: 'International Conference on Cognitive Computing in Engineering, Communications, Sciences and Biomedical Health Informatics (IC3ECSBHI)', doi: '10.1109/ic3ecsbhi63591.2025.10991074', c: 5 },
  { id: 'C6', t: 'Explainable FL-Based Framework for Diagnosis of Diabetic Retinopathy in Healthcare 4.0 Environment', v: 'IEEE ICSPIS', y: 2024, th: 'private', au: 'P. Patel, N. Jain, H. Patni, F. Ramoliya, R. Gupta, S. Tanwar, H. Shahinzadeh', at: '85–89', vf: '10th International Conference on Signal Processing and Intelligent Systems (ICSPIS)', doi: '10.1109/ICSPIS65223.2024.10931114' },
  { id: 'C7', t: 'SDN-care: Deep Learning-assisted Software Defined Networking Framework for IoT-Healthcare', v: 'IEEE GLOBECOM', y: 2024, th: 'secure', au: 'Y. Patel, M. Kumhar, F. Ramoliya, R. Gupta, J. Bhatia, S. Tanwar, A. Jindal, J. Rodrigues', at: '2123–2128', vf: 'IEEE Global Communications Conference (GLOBECOM)', doi: '10.1109/globecom52923.2024.10901072', c: 2 },
  { id: 'C8', t: 'XSH-ParK: XAI-based Parkinson Disease Diagnosis Framework for Smart Healthcare Using MRI Images', v: 'IEEE GLOBECOM', y: 2024, th: 'explainable', au: 'S. Vaghasiya, F. Ramoliya, R. Gupta, S. Tanwar, J. Rodrigues, I. Woungang', at: '3521–3526', vf: 'IEEE Global Communications Conference (GLOBECOM)', doi: '10.1109/globecom52923.2024.10901665', c: 2 },
  { id: 'C9', t: 'EL-FAM: Power System Intrusion Detection with Ensemble Learning for False Alarm Mitigation', v: 'IEEE CITS', y: 2024, th: 'secure', au: 'A. Bhavsar, S. Agvan, F. Ramoliya, M. Obaidiat, R. Gupta, S. Tanwar, K. Hsiao', at: '1–5', vf: 'International Conference on Computer, Information and Telecommunication Systems (CITS)', doi: '10.1109/cits61189.2024.10607986', c: 4 },
  { id: 'C10', t: 'Smart-Sec: DL-based Cyber Threat Detection for Autonomous Smart Home System to Enhance Human Life Expectancy', v: 'IEEE CONECCT', y: 2024, th: 'secure', au: 'N. Jain, M. Patel, F. Ramoliya, R. Gupta, S. Tanwar, D. Garg', at: '1–6', vf: 'IEEE International Conference on Electronics, Computing and Communication Technologies (CONECCT)', doi: '10.1109/conecct62155.2024.10677162' },
  { id: 'C11', t: 'X-CaD: Explainable AI for Skin Cancer Diagnosis in Healthcare 4.0 Telesurgery', v: 'IEEE ICC', y: 2024, th: 'explainable', first: true, au: 'F. Ramoliya, K. Gohil, A. Gohil, R. Gupta, R. Kakkar, S. Tanwar, J. Rodrigues', at: '238–243', vf: 'IEEE International Conference on Communications (ICC)', doi: '10.1109/icc51166.2024.10622832', c: 7 },
  { id: 'C12', t: 'X-NET: Explainable AI-Based Network Data Security Framework for Healthcare 4.0', v: 'IEEE ICC Workshops', y: 2024, th: 'explainable', au: 'N. Patel, F. Ramoliya, N. Jadav, R. Gupta, S. Tanwar, G. Aujla', at: '481–486', vf: 'IEEE International Conference on Communications Workshops (ICC Workshops)', doi: '10.1109/iccworkshops59551.2024.10615382', c: 6 },
  { id: 'C13', t: 'Deep Learning-based Intrusion Detection Approach for Autonomous Electric Vehicles', v: 'IEEE ICC Workshops', y: 2024, th: 'secure', first: true, au: 'F. Ramoliya, K. Darji, C. Trivedi, R. Gupta, R. Kakkar, S. Tanwar, S. Agrawal', at: '1828–1833', vf: 'IEEE International Conference on Communications Workshops (ICC Workshops)', doi: '10.1109/iccworkshops59551.2024.10615796', c: 5 },
  { id: 'C14', t: 'TL-AGRO: Transfer Learning-based Perilous Insect Detection Framework for Smart Agriculture Underlying Edge Computing', v: 'IEEE CONIT', y: 2024, th: 'applied', first: true, au: 'F. Ramoliya, K. Darji, R. Kakkar, R. Gupta, S. Tanwar, S. Agrawal', at: '1–6', vf: '4th International Conference on Intelligent Technologies (CONIT)', doi: '10.1109/conit61985.2024.10627105', c: 3 },
  { id: 'C15', t: 'A Green IoT-Integrated AI-Based EV Scheduling Scheme for Efficient Charging Station Selection', v: 'IEEE IWCMC', y: 2024, th: 'applied', first: true, au: 'F. Ramoliya, R. Gupta, K. Darji, C. Trivedi, R. Kakkar, S. Tanwar, M. Guizani', at: '327–332', vf: 'International Wireless Communications and Mobile Computing (IWCMC)', doi: '10.1109/iwcmc61514.2024.10592470', c: 4 },
  { id: 'C16', t: 'FAST: AI-based Network Traffic Analysis and Load Balancing Framework Underlying SDN Clusters', v: 'IEEE SCIoT', y: 2024, th: 'applied', au: 'D. Shah, D. Shah, F. Ramoliya, R. Gupta, H. Shah, S. Tanwar, H. Shahinzadeh, D. Garg', at: '82–87', vf: '8th International Conference on Smart Cities, Internet of Things and Applications (SCIoT)', doi: '10.1109/sciot62588.2024.10570111', c: 9 },
  { id: 'C17', t: 'Ensemble Learning for Network Data Classification with SDN Clustering Underlying Smart Power Grid-Enabled Smart Cities', v: 'IEEE ICPEICES', y: 2024, th: 'applied', au: 'M. Patel, N. Jain, J. Patel, F. Ramoliya, R. Gupta, S. Tanwar', at: '470–475', vf: 'IEEE Third International Conference on Power Electronics, Intelligent Control and Energy Systems (ICPEICES)', doi: '10.1109/icpeices62430.2024.10719285', c: 2 },
  { id: 'C18', t: 'DNN-based Secure Remote Patient Data Analysis Framework for Improving Human Life Expectancy in Healthcare 4.0', v: 'Procedia Computer Science', y: 2024, th: 'secure', au: 'K. Darji, F. Ramoliya, R. Kakkar, R. Gupta, S. Tanwar, D. Garg', at: '235, 549–558', vf: 'Procedia Computer Science', doi: '10.1016/j.procs.2024.04.054', c: 3 },
  { id: 'C19', t: 'SEAM: Deep Learning-based Secure Message Exchange Framework for Autonomous EVs', v: 'IEEE GLOBECOM Workshops', y: 2023, th: 'secure', first: true, au: 'F. Ramoliya, R. Kakkar, R. Gupta, S. Tanwar, S. Agrawal', at: '80–85', vf: 'IEEE Globecom Workshops (GC Wkshps)', doi: '10.1109/gcwkshps58843.2023.10465168', c: 8 },
  { id: 'C20', t: 'Transfer Learning and CNN-Based Vehicle Identification Approach for Hit-and-Run Cases', v: 'IEEE AECE', y: 2023, th: 'applied', au: 'K. Darji, F. Ramoliya, C. Trivedi, R. Gupta, R. Kakkar, S. Tanwar, D. Garg', at: '898–902', vf: '3rd International Conference on Advancement in Electronics and Communication Engineering (AECE)', doi: '10.1109/aece59614.2023.10428292', c: 1 },
  { id: 'C21', t: 'Deep and Transfer Learning-based Research Article Recommendation System for Healthcare Services', v: 'IEEE ICI', y: 2023, th: 'applied', au: 'C. Trivedi, F. Ramoliya, R. Gupta, R. Kakkar, S. Tanwar, S. Agrawal', at: '1–6', vf: 'Second International Conference on Informatics (ICI)', doi: '10.1109/ici60088.2023.10421143', c: 1 },
  { id: 'C22', t: 'DL-Based Secure Wearable Scheme for Remote Patient Data Monitoring in Healthcare 4.0', v: 'IEEE ICCCIS', y: 2023, th: 'secure', first: true, au: 'F. Ramoliya, K. Darji, R. Gupta, R. Kakkar, S. Tanwar, A. Kumari', at: '757–762', vf: 'International Conference on Computing, Communication, and Intelligent Systems (ICCCIS)', doi: '10.1109/icccis60361.2023.10425096', c: 10 },
];

export const research = {
  stats: [
    { value: '28', label: 'peer-reviewed papers' },
    { value: '6', label: 'journal articles' },
    { value: '217', label: 'citations' },
    { value: '7', label: 'h-index' },
  ],
  // the four most cited, newest first
  selected: [...papers].sort((a, b) => (b.c ?? 0) - (a.c ?? 0)).slice(0, 4).sort((a, b) => b.y - a.y),
};

// newest first; from/to are fractional years (Jul 2026 = 2026.5), no `to` means it is still going
export interface Stint { role: string; where: string; when: string; from: number; to?: number; kind: 'job' | 'study' | 'pubs'; }
export const path: Stint[] = [
  { role: 'Software Engineer, AI', where: 'Cactus Communications · Paperpal', when: 'Jul 2026 – Present', from: 2026.5, kind: 'job' },
  { role: 'Software Engineer', where: 'Cactus Labs and Paperpal', when: 'Jul 2025 – Jun 2026', from: 2025.5, to: 2026.5, kind: 'job' },
  { role: 'Machine Learning Intern', where: 'Cactus Labs, Applied AI', when: 'Jan – Jun 2025', from: 2025, to: 2025.5, kind: 'job' },
  { role: 'Backend ML Intern', where: 'Cactus Labs and Paperpal', when: 'May – Jul 2024', from: 2024 + 4 / 12, to: 2024 + 7 / 12, kind: 'job' },
  { role: 'Research', where: '28 peer-reviewed papers', when: '2023 – 2026', from: 2023, to: 2027, kind: 'pubs' },
  { role: 'B.Tech, Computer Science and Engineering', where: 'Nirma University', when: '2021 – 2025', from: 2021 + 7 / 12, to: 2025 + 5 / 12, kind: 'study' },
];

// in the order travelled; id is the ISO 3166 numeric code
export const travel = {
  dek: 'Travel geek. Most of my photos are of the places I’ve been, and very few are of me.',
  countries: [
    { id: '231', name: 'Ethiopia', tz: 'Africa/Addis_Ababa' },
    { id: '710', name: 'South Africa', tz: 'Africa/Johannesburg' },
    { id: '792', name: 'Turkey', tz: 'Europe/Istanbul' },
    { id: '398', name: 'Kazakhstan', tz: 'Asia/Almaty' },
    { id: '372', name: 'Ireland', tz: 'Europe/Dublin' },
  ],
  continents: 3,
  // named as in the DataMeet boundaries; the map hatches these
  states: [
    'Arunachal Pradesh',
    'Assam',
    'Delhi',
    'Gujarat',
    'Himachal Pradesh',
    'Jammu & Kashmir',
    'Kerala',
    'Maharashtra',
    'Meghalaya',
    'Odisha',
    'Punjab',
    'Rajasthan',
    'Sikkim',
    'Uttar Pradesh',
    'Uttarakhand',
    'West Bengal',
  ],
};

// award marks the entries the structured data lists as awards
export const recognition: { what: string; where: string; award?: true }[] = [
  { what: 'Rising Star of the Year', where: 'Cactus Communications, FY 2025–26', award: true },
  { what: 'Overall first prize, MINeD’24', where: 'and second in the Cactus Communications track, for AiReS', award: true },
  { what: 'IEEE ComSoc student travel grants', where: 'IEEE ICC 2024, Denver · IEEE GLOBECOM 2024, Cape Town', award: true },
  { what: 'Co-host, OpenAI Codex community events', where: 'Developer meetup and hackathon, Mumbai, 2026' },
  { what: 'Mentor and judge', where: 'HackaMINeD 2025 and 2026' },
  { what: 'Reviewer', where: 'IEEE Access, IEEE GLOBECOM 2023 and 2024' },
];
