/* Single source of truth for the portfolio. Every layout option renders from window.SITE.
   Facts come from the resume project pages; do not invent numbers here. */
window.SITE = {
  profile: {
    name: 'Jacob Needham',
    roles: ['Data Scientist', 'Mechanical Engineer', 'Agentic Developer'],
    photo: '../shared/jacob.png',
    bio: 'I love finding elegant solutions to complicated problems. Each project here was chosen to answer one question about what a person can now do with AI agents.',
    belief: {
      h: 'What I believe',
      lead: 'The frontiers of thinking are found in the gaps between fields. Finding and implementing those gaps through AI empowered research is the future of business.',
      p: 'AI lets one person make those connections quickly: read across many disciplines, link them and have a working prototype in days. Knowing which connections matter, what counts as evidence and when to stop is still up to the person.',
      nextH: 'Where I want to go next',
      next: 'Language models learn the world from text written about it. I want to work on giving them physical models they can build, train and query, such as physics-informed neural networks, so their reasoning is anchored in the mathematics that governs a system and not only in descriptions of it.'
    },
    links: [
      { label: 'GitHub', href: 'https://github.com/needsomeham/' },
      { label: 'Lost Mountain Engraving', href: 'https://lostmountainengraving.com' },
      { label: 'Request resume', request: true }
    ],
    /* Resume is sent by hand, not hosted. endpoint is a form service URL (for example Formspree) that
       emails the request to Jacob; extra holds any fields the service needs. While endpoint is null the
       form shows but cannot send. */
    resumeRequest: {
      endpoint: 'https://formspree.io/f/mjywnyge',
      extra: {},
      intro: 'Leave your email and I will send my resume, usually within a day.',
      privacy: 'Used only to reply to you.'
    }
  },

  /* tabs shown in every project breakout, in this order */
  tabs: ['overview', 'architecture', 'code', 'papers'],

  projects: [
    {
      id: 'lme', title: 'Lost Mountain Engraving', kind: 'Founder', year: '2018, 2026',
      tagline: 'A company run end to end through AI agents: design on a 3D bottle in the browser, software carries it to the laser, and teammates who do not code build inside guard rails.',
      theme: 'Agentic full-stack development',
      shows: 'A company can be run end to end through agents, and the guard rails that keep agents coordinated are what let teammates who do not code build production software.',
      stats: [
        { n: 'Live', l: 'open to customers since October 27, 2026' },
        { n: 'Click to laser', l: "a customer's design becomes a machine job with no hand rework" },
        { n: 'Team of 3', l: 'two of them not engineers, shipping production work through agents' },
        { n: 'Every route', l: 'API access is checked automatically before any change lands' }
      ],
      overview: [
        { h: 'The problem', p: 'Custom engraving is labor: every order needs artwork cleaned up, fitted to a curved surface and turned into a machine job by hand. I rebuilt the business so software does that work.' },
        { h: 'The team', p: 'I am the technical founder: architecture, infrastructure, security and the agent workflow. Kayson leads design and aesthetics. Joseph leads idea generation. Neither needs to be an engineer to ship.' },
        { h: 'What I learned', p: 'Agents write code fast; the scarce thing is coordination. Claims and locks, typed contracts, decision records and checks that fail loudly are what let three people run a system this size.' }
      ],
      architecture: {
        caption: 'From a customer click to a laser job',
        flow: [
          { name: 'Storefront + 3D studio', detail: 'Next.js, React, three.js' },
          { name: 'Render service', detail: 'Server-side engine: the one place burn geometry is computed' },
          { name: 'API + operator CRM', detail: 'Typed contracts, authorization matrix on every route' },
          { name: 'Postgres', detail: 'Supabase with row-level security' },
          { name: 'Art to laser pipeline', detail: 'Vector tracing, cylinder wrap, seam handling, burn simulation' },
          { name: 'Laser loading', detail: 'USB or a serial push from the operator CRM' }
        ],
        side: ['Stripe checkout', 'Shippo labels', 'Image moderation', 'Cloudflare tunnel + Terraform', 'Monitoring and backups']
      },
      code: [
        { title: 'Authorization analyzer', lang: 'TypeScript', note: 'Checks every API route against an authorization matrix using the TypeScript compiler.', access: 'Private repo, walkthrough on request' },
        { title: 'Cylinder wrap and seam handling', lang: 'TypeScript', note: 'Maps flat artwork onto the bottle and keeps designs off the seam.', access: 'Private repo, walkthrough on request' },
        { title: 'Terrain art generator', lang: 'Python', note: 'Elevation data to engravable line art, deterministic to the byte.', access: 'Private repo, walkthrough on request' }
      ],
      papers: []
    },
    {
      id: 'iterum', title: 'Iterum Capital', kind: 'Founder', year: '2022 - 2026',
      tagline: 'One problem followed for four years: from a question in a class, through research and a backtest, to an institutional pitch, a secured two-machine trading system and a verdict.',
      theme: 'Research carried to the end',
      shows: 'I stay with a problem until it gives an answer, and I find the people it needs. The research took years by hand; the system those years never reached was built, secured and tested with agents in June 2026.',
      stats: [
        { n: '2 machines', l: 'the one that searches never touches the broker' },
        { n: 'Seen through', l: 'a class problem carried to a pitch, a built system and a verdict' },
        { n: 'Paper only', l: 'cycles filled on a paper account; live profit was never shown' },
        { n: 'Clear verdict', l: 'it needs an institutional partner, and I can say exactly why' }
      ],
      overview: [
        { h: 'The idea', p: 'Trade a cycle of currencies that ends where it started. If the product of the rates around the path is greater than one, the cycle finishes with more capital than it began with.' },
        { h: 'The system', p: 'The algorithm runs on its own machine and never touches money. The execution machine re-validates every path, so a path from a compromised algorithm host becomes an order only if it passes six checks against prices that host cannot touch.' },
        { h: 'Where it ended', p: 'Cycles filled on a paper account, then the real constraint surfaced: the broker requires institutional status for this style of leveraged FX. Live profit was never demonstrated. The strategy needs an institutional partner.' }
      ],
      architecture: {
        caption: 'Security by separation',
        flow: [
          { name: 'Market data', detail: 'Interactive Brokers quotes, 97 pairs, 23 currencies' },
          { name: 'System One: execution', detail: 'Rate matrices, six pre-trade checks, order engine, write-ahead log' },
          { name: 'Signed link', detail: 'HMAC-SHA256, sequence numbers, timestamp window, firewalled port' },
          { name: 'System Two: algorithm', detail: 'Linux, systemd, Numba kernel; proprietary method kept out of the repo' },
          { name: 'Paths back to System One', detail: 'Re-priced and re-validated before any order' }
        ],
        side: ['Unwind to USD on fault', 'Boot reconciliation halts on mismatch', 'Web control center', 'Security audit of host and source']
      },
      code: [
        { title: 'Wire protocol and HMAC', lang: 'Python', note: 'Packet signing, sequence and replay window shared by both machines.', access: 'Private repo, walkthrough on request' },
        { title: 'Order engine and write-ahead log', lang: 'Python', note: 'Concurrent legs, unwind on fault, reconciliation on boot.', access: 'Private repo, walkthrough on request' }
      ],
      papers: []
    },
    {
      id: 'research', title: 'Trading Research', kind: 'Research', year: '2026',
      tagline: 'Can the emergent properties of markets be rederived from individual agents and a stated set of assumptions? Built on a wide quant knowledge graph, under rules made to kill my own ideas.',
      theme: 'Emergence from individual agents',
      shows: 'The founding idea is that markets may move the way life economizes on entropy. This is how I research with agents: build the knowledge base first, derive from it, and let adversarial tests decide what survives.',
      stats: [
        { n: '3 mechanisms', l: 'in model: fat tails, volatility memory and leverage sign from participant structure' },
        { n: '1 overturned', l: 'my best headline, by my own adversarial review' },
        { n: 'Trusted nulls', l: 'a registered miss is reported with the same weight as a pass' },
        { n: '0 promoted', l: 'no trading edge survived the gates, so none went live' }
      ],
      overview: [
        { h: 'The questions', p: 'Can entropy gradients be made rigorous as what arbitrage consumes? Is an economy a gradient-consuming emergent system that can be built from micro agents up to macro regularities?' },
        { h: 'Findings', p: 'An emergence battery read 7 pass, 1 split; the measurements largely stand, but an adversarial review overturned the causal claim built on them. A volatility-feedback model reproduces a fat tail (exponent 3.19, ±0.16 across seeds) only with a hand-built feedback law near a critical setting.' },
        { h: 'What I learned', p: 'An AI research team will happily confirm a hypothesis unless the process is built to attack it. Pre-registration and kill tests let me trust a null as much as a pass.' }
      ],
      architecture: {
        caption: 'How a claim earns its place',
        flow: [
          { name: 'Sources', detail: 'Textbooks and papers through a four-engine conversion chain' },
          { name: 'Knowledge vault', detail: 'Linked notes with an epistemic label on every claim' },
          { name: 'Pre-registered experiment', detail: 'Thresholds fixed before the test is run' },
          { name: 'Adversarial review', detail: 'Red-team councils, judge panels, blind control arms' },
          { name: 'Verdict', detail: 'Pass, null or killed, recorded either way' }
        ],
        side: ['Deflated Sharpe ratio', 'Hansen SPA', 'Placebo event studies', 'Capacity audits']
      },
      code: [
        { title: 'Backtest engine', lang: 'Python', note: 'The active harness, with built-in self-tests.', access: 'Private repo, walkthrough on request' },
        { title: 'Document conversion chain', lang: 'Python', note: 'Quality-scored fallback across four engines, sandboxed downloads.', access: 'Private repo, walkthrough on request' }
      ],
      papers: [
        { title: 'Entropy, arbitrage and knowledge', note: 'Research thread', href: null },
        { title: 'The economization bridge', note: 'Research summary with the overturned headline', href: null }
      ]
    },
    {
      id: 'graph', title: 'Knowledge Graph', kind: 'Agentic coding', year: '2026',
      tagline: 'Can frontier models write engineering-level reports with citations? A citation-verified graph of mathematics, science and engineering, and a team of agents writing from it, built to find out.',
      theme: 'A question, tested',
      shows: 'Can frontier models write engineering-level reports with citations an engineer can check? So far: yes to a report whose every claim can be traced and every number rerun, not yet to one an engineer has signed.',
      stats: [
        { n: '3,000+ notes', l: 'across math, science and engineering, verified by a second agent' },
        { n: '2,900+ scripts', l: 'recompute the formulas and worked numbers' },
        { n: '9 of 12', l: 'planted errors caught when the checker itself was tested' },
        { n: '0 signed', l: 'no engineer has reviewed a report yet' }
      ],
      overview: [
        { h: 'The problem', p: 'An engineer cannot sign off on a document whose assumptions, methods and citations cannot be traced.' },
        { h: 'Results', p: 'The graph grew from a mathematics core into engineering, physics, computing and chemistry. Agents wrote four trial design documents from it, and a second agent recalculated each one. The main numbers agreed, every document came back with corrections, and no engineer has reviewed one yet.' },
        { h: 'What I learned', p: 'In a controlled eval the graph bought traceability, not correctness. A later experiment agreed: reading it made no detectable difference to recovering equations from data, while a stronger model failed far less often. Checking mattered as much. The checker caught 9 of 12 planted errors, and a second check of design numbers still found unsafe ones, so notes someone could act on now get both.' }
      ],
      architecture: {
        caption: 'Roles around a typed graph',
        flow: [
          { name: 'Sources', detail: 'Tiered source notes with verbatim extracts' },
          { name: 'Worker agents', detail: 'Write concept, method and playbook notes' },
          { name: 'Verifier agents', detail: 'Check every citation against the extract' },
          { name: 'Deterministic checks', detail: 'Scripts recompute each worked example' },
          { name: 'Reader agents', detail: 'Traverse the graph to write a design document' }
        ],
        side: ['Orchestrator hands out tickets', 'Model tier per job', 'Lint-clean main', 'Resumable sessions']
      },
      code: [
        { title: 'Graph tool', lang: 'Python', note: 'Build, lint and index the vault; enforces size budgets.', access: 'Private repo, walkthrough on request' }
      ],
      papers: [
        { title: 'Agent graph traversal and context budgets', note: 'Research report', href: null },
        { title: 'Professional grade agent deliverables', note: 'Research report', href: null },
        { title: 'Pilot eval results', note: '20 questions, four arms', href: null }
      ]
    },
    {
      id: 'homes', title: 'Home Pricing Engine', kind: 'Agentic coding', year: '2026',
      tagline: 'A specified goal handed to AI agents in place of a data scientist: a home valuation with a calibrated uncertainty interval, a forecast, and a buy, hold or pass report.',
      theme: 'Agents as the data scientist',
      shows: 'Agents know the data-science literature well enough to turn a stated goal into real prediction. The person is still in it: I chose the goal, set the standard of honesty and decided which number to believe.',
      stats: [
        { n: '8.45%', l: 'median error on later sales the model had not seen' },
        { n: '90.7%', l: 'of sales fall inside the stated 90% interval' },
        { n: 'A decision', l: 'address in; buy, hold or pass with an offer range out' },
        { n: '2.95%', l: 'one-year forecast error in backtest, vs 5.13% for a random walk' }
      ],
      overview: [
        { h: 'The problem', p: 'A single price estimate hides the thing a buyer needs most: how wrong it might be.' },
        { h: 'Decisions that mattered', p: 'Raw quantile intervals covered 73.5% when they claimed 90%. Conformal calibration fixed it. A red-team found the calibration set was used twice; I kept the lower, honest number.' },
        { h: 'Limits', p: 'Coverage on the highest-priced third of homes is 83.5%. The forecast variant was chosen on the same backtest that scores it, so its error figure is not clean out-of-sample. There is no head-to-head test against Zillow yet.' }
      ],
      architecture: {
        caption: 'Valuation, forecast, decision',
        flow: [
          { name: 'Data', detail: 'Sales, listings, ZIP-level home value index, FEMA risk' },
          { name: 'Valuation model', detail: 'Gradient-boosted quantiles with conformal calibration' },
          { name: 'Forecast engine', detail: 'Monte Carlo with volatility, regimes and jump tails' },
          { name: 'Decision tool', detail: 'Comps, area risk, deal score, offer range' },
          { name: 'Report', detail: 'Versioned Markdown and PDF per property' }
        ],
        side: ['Python library', 'CLI', 'FastAPI web API']
      },
      code: [
        { title: 'Conformal interval calibration', lang: 'Python', note: 'CQR with Mondrian strata and adaptive conformal inference.', access: 'Private repo, walkthrough on request' },
        { title: 'Forecast engine', lang: 'Python', note: 'GARCH, regime switching and jump tails against a random-walk benchmark.', access: 'Private repo, walkthrough on request' }
      ],
      papers: [
        { title: 'Decision log', note: 'Every modeling decision and its rationale', href: null },
        { title: 'Validation summary', note: 'Out-of-sample results and known weak spots', href: null }
      ]
    }
  ],

  /* smaller public work, shown as plain links under the main projects */
  more: [
    { label: 'School projects', note: 'Java, algorithms and data structures', href: 'https://github.com/needsomeham/School_Projects' },
    { label: 'Balloon Game', note: 'Python', href: 'https://github.com/needsomeham/BalloonGame' }
  ]
};

/* review aid: apply the colour scene chosen on the options page */
try { var s = localStorage.getItem('scene'); if (s) document.documentElement.dataset.scene = s; } catch (e) {}
