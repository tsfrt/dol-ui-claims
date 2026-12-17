import { Card, Loading } from "../components/ui.jsx";
import { TECH_COLORS, go, moneyShort, num, pct, useApi } from "../lib.js";

const ANALYST = "#f472b6";
const DBX = "#ff6b4a";

const TECHNIQUES = [
  {
    key: "rules",
    color: TECH_COLORS.rules,
    glyph: "⚖",
    name: "Deterministic rules",
    tagline: "Codify law and federal intel matches",
    catches: "Known schemes with a clear test: deceased or incarcerated claimants, working while claiming, concurrent interstate claims, identity mismatches.",
    how: ["Join every claim week to six federal intel sources", "Apply 10 Python rules inside the streaming pipeline", "Write each hit with evidence to a findings table"],
    best: "Explainable to the claimant and auditors",
    watch: "Only finds what someone wrote a rule for",
    platform: ["Lakeflow Declarative Pipelines", "Unity Catalog lineage", "Lakebase rule toggles"],
    route: "/detection",
  },
  {
    key: "ml",
    color: TECH_COLORS.ml,
    glyph: "◈",
    name: "Behavioral ML model",
    tagline: "Find organized rings that look clean claim by claim",
    catches: "Coordinated fraud: shared bank accounts, devices and subnets, employer concentration, thin or synthetic wage histories.",
    how: ["Build behavioral features across states and claimants", "Train gradient boosting on adjudicated outcomes", "Track, evaluate and register every version"],
    best: "Generalizes to patterns no rule describes",
    watch: "Needs labeled history and monitoring for drift",
    platform: ["MLflow evaluation", "Unity Catalog model registry", "Serverless jobs"],
    route: "/detection",
  },
  {
    key: "agent",
    color: TECH_COLORS.agent,
    glyph: "✦",
    name: "Genie agent",
    tagline: "Investigate the hardest cases like an analyst would",
    catches: "Ambiguous and conflicting cases: rules and model disagree, multi-state histories, or high dollar exposure.",
    how: ["Plan an investigation from the case context", "Run governed SQL across claims, intel and links", "Return a verdict, a written report and the SQL trace"],
    best: "Reasons across sources and shows its work",
    watch: "Higher cost per case, so it's aimed at the priority queue",
    platform: ["Genie Agent mode", "Unity Catalog metadata", "Serverless SQL"],
    route: "/cases",
  },
  {
    key: "analyst",
    color: ANALYST,
    glyph: "✎",
    name: "Analyst-authored rules",
    tagline: "Turn investigator know-how into production rules in minutes",
    catches: "Emerging schemes that analysts spot first, written in plain English and checked against history before they go live.",
    how: ["An LLM drafts SQL grounded in Unity Catalog metadata", "Backtest it against adjudicated outcomes", "Promote it once precision and hit-rate gates pass"],
    best: "No engineering ticket between insight and detection",
    watch: "Gated so a noisy rule can't flood the queue",
    platform: ["Foundation Model API", "Unity Catalog metadata", "Lakebase rule registry"],
    route: "/rules",
  },
];

const MATRIX = [
  ["Explains each decision", [3, 2, 3, 3]],
  ["Finds new or unknown patterns", [1, 3, 2, 2]],
  ["Screens every claim, every week", [3, 3, 1, 3]],
  ["Works without labeled history", [3, 1, 3, 2]],
  ["Low cost per claim", [3, 3, 1, 3]],
  ["Fast to change", [2, 2, 3, 3]],
];

export default function FraudDetection() {
  const overview = useApi("/overview");
  const detection = useApi("/detection");
  const platform = useApi("/platform");
  if (!overview.data || !detection.data || !platform.data) {
    if (overview.loading || detection.loading || platform.loading) return <Loading h={600} />;
    return <div className="empty">Unavailable</div>;
  }
  const k = overview.data.kpis;
  const t = overview.data.techniques;
  const s = platform.data.stats;
  const g = platform.data.governance || {};
  const mm = detection.data.model.metrics;
  const agent = detection.data.agent;
  const code = detection.data.code || {};

  const metric = {
    rules: [num(t.rules), "claimants flagged", `${detection.data.rules.length} rules · ${(platform.data.intel || []).length} intel sources`],
    ml: [num(t.ml), "claimants flagged", `AUC ${mm.roc_auc?.toFixed(2)} · precision ${pct(mm.precision, 0)}`],
    agent: [num(t.agent_reviews), "cases investigated", `${num(t.agent)} confirmed · ${agent.avg_queries?.toFixed(1) || "—"} SQL queries each`],
    analyst: [num(s.custom_rules || 0), "rules promoted", `${num(s.custom_findings || 0)} findings · precision ≥ 60%, hit rate ≤ 15%`],
  };
  const codeLink = { rules: code.rules, ml: code.ml, agent: code.agent, analyst: code.rule_studio };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Platform · Fraud detection</div>
          <h1>Four techniques, one governed platform</h1>
          <div className="sub">
            No single method catches all UI fraud. Rules enforce what's known, a model finds what's hidden, an agent investigates what's ambiguous, and analysts encode what's new.
            On Databricks, all four run on the same data, under the same governance, and feed one case queue.
          </div>
        </div>
      </div>

      <div className="fd-hero">
        <HeroStat label="Claimants screened" value={num(k.claimants)} foot={`${num(k.claims)} claims across ${k.states} states`} c="#cbd5e1" />
        <HeroStat label="Flagged for action" value={num(k.flagged)} foot={`${pct(k.flag_rate, 0)} of claimants · ${num(k.fraud)} fraud, ${num(k.ineligible)} ineligible`} c="#ff4d6d" />
        <HeroStat label="Payments at risk" value={moneyShort(k.at_risk)} foot={`of ${moneyShort(k.total_paid)} paid`} c="#ffb020" />
        <HeroStat label="Caught only by the model" value={num(t.ml_only)} foot={`${moneyShort(t.ml_only_paid)} paid to claimants every rule cleared`} c={TECH_COLORS.ml} />
      </div>

      <Card className="mt" title="How a claim moves through detection" hint="Every stage reads and writes governed Delta tables in Unity Catalog; analyst decisions land in Lakebase">
        <div className="fd-flow">
          <FlowStage c="#34d399" title="Ingest" value={num(s.events)} unit="events" sub="Zerobus, file drops and Delta Sharing" />
          <Arrow />
          <FlowStage c="#94a3b8" title="Normalize" value={num(s.claims)} unit="claims" sub={`${s.states} state formats into one model`} />
          <Arrow />
          <div className="fd-fan">
            <FlowStage c={TECH_COLORS.rules} title="Rules" value={num(t.rules)} unit="flagged" sub="Every claim" small />
            <FlowStage c={TECH_COLORS.ml} title="ML model" value={num(t.ml)} unit="flagged" sub="Every claimant" small />
            <FlowStage c={ANALYST} title="Analyst rules" value={num(s.custom_findings || 0)} unit="findings" sub="Promoted rules" small />
          </div>
          <Arrow />
          <FlowStage c={TECH_COLORS.agent} title="Genie agent" value={num(t.agent_reviews)} unit="investigated" sub="Priority and disputed cases" />
          <Arrow />
          <FlowStage c="#ff4d6d" title="Case queue" value={num(k.flagged)} unit="cases" sub="Analyst determination" />
        </div>
      </Card>

      <div className="fd-techs mt">
        {TECHNIQUES.map((x) => (
          <TechCard key={x.key} x={x} metric={metric[x.key]} link={codeLink[x.key]} />
        ))}
      </div>

      <div className="grid g-12 mt">
        <Card className="span-5" title="Why layers beat any single method" hint="Distinct claimants flagged by each technique">
          <Venn rulesOnly={t.rules_only} both={t.both} mlOnly={t.ml_only} />
          <div className="fd-venn-notes">
            <div><b style={{ color: TECH_COLORS.ml }}>{num(mm.ml_only_true_fraud)}</b> confirmed fraud cases surfaced only by the model</div>
            <div><b style={{ color: TECH_COLORS.rules }}>{num(mm.rules_only_true_fraud)}</b> only by rules, because a known intel hit needs no pattern</div>
            <div><b style={{ color: TECH_COLORS.agent }}>{num(t.agent)}</b> of {num(t.agent_reviews)} agent investigations ended in a fraud or ineligible verdict</div>
          </div>
        </Card>
        <Card className="span-7" title="Each technique has a job" hint="Relative strengths in this solution">
          <div className="fd-matrix">
            <div />
            {TECHNIQUES.map((x) => <div key={x.key} className="fd-matrix-head" style={{ color: x.color }}><span>{x.glyph}</span>{x.name}</div>)}
            {MATRIX.map(([label, scores]) => (
              <Row key={label} label={label} scores={scores} />
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt fd-why" stripe={`linear-gradient(90deg, ${DBX}, #ffb020)`} title={<span>Why Databricks</span>} hint="What the platform adds beyond the techniques themselves">
        <div className="fd-pillars">
          <Pillar icon="⇣" title="One copy of every source" proof={`${num(s.events)} events · ${s.states} states · 3 channels`}
            body="Zerobus Ingest, Auto Loader, Delta Sharing and Lakehouse Federation bring state and federal data into one lakehouse without a separate ETL tier or extra copies of PII." />
          <Pillar icon="⛨" title="One governance model" proof={`${num(g.tagged_columns)} tagged columns · 5 ABAC policies`}
            body="Unity Catalog masks and row filters apply the same way to the pipeline, the model, the agent and the app. A state analyst sees only their state, wherever they look." />
          <Pillar icon="⧉" title="Every technique on the same data" proof={`${num(s.rule_findings)} rule · ${num(s.ml_findings)} ML · ${num(s.agent_findings)} agent findings`}
            body="Rules, features, model scores and agent verdicts read and write the same gold tables, so nothing is exported between tools and results line up claimant by claimant." />
          <Pillar icon="✦" title="AI grounded in governed data" proof={`${agent.avg_queries?.toFixed(1) || "—"} SQL queries per investigation, all traced`}
            body="Genie agents and the rule author work from Unity Catalog metadata and run SQL under governed identities. Every step is recorded, so a verdict can be audited." />
          <Pillar icon="↻" title="Full model lifecycle" proof={`AUC ${mm.roc_auc?.toFixed(2)} · ${num(mm.train_rows)} training rows`}
            body="MLflow tracks each training run and its evaluation, and the Unity Catalog registry versions the model with lineage back to the features that trained it." />
          <Pillar icon="▣" title="Decisions close the loop" proof="Databricks App · Lakebase Postgres"
            body="Analysts work in a Databricks App and record determinations in Lakebase. Those outcomes become the labels for the next model and the backtest set for new rules." />
        </div>
        <div className="fd-compare">
          <div className="fd-compare-col before">
            <div className="fd-compare-title">Typical stack</div>
            {["ETL tool", "Data warehouse", "ML platform", "LLM service", "Case database"].map((b) => <span key={b} className="fd-box">{b}</span>)}
            <div className="fd-compare-foot">5 systems · PII copied into each · access rules re-implemented 5 times</div>
          </div>
          <div className="fd-compare-arrow">→</div>
          <div className="fd-compare-col after">
            <div className="fd-compare-title">Databricks Data Intelligence Platform</div>
            <div className="fd-platform">
              {["Lakeflow", "Databricks SQL", "MLflow", "Genie agents", "Databricks Apps", "Lakebase"].map((b) => <span key={b} className="fd-box on">{b}</span>)}
              <div className="fd-uc">Unity Catalog · one copy of the data · one set of policies · end-to-end lineage</div>
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}

const HeroStat = ({ label, value, foot, c }) => (
  <div className="card fd-stat" style={{ "--c": c }}>
    <div className="kpi-label">{label}</div>
    <div className="fd-stat-value">{value}</div>
    <div className="kpi-foot">{foot}</div>
  </div>
);

const FlowStage = ({ c, title, value, unit, sub, small }) => (
  <div className={`fd-stage ${small ? "small" : ""}`} style={{ "--c": c }}>
    <div className="fd-stage-title">{title}</div>
    <div className="fd-stage-value">{value}<span>{unit}</span></div>
    <div className="fd-stage-sub">{sub}</div>
  </div>
);

const Arrow = () => <div className="arch-flow"><span /><span /><span /></div>;

function TechCard({ x, metric, link }) {
  const [value, unit, foot] = metric;
  return (
    <section className="card fd-tech" style={{ "--c": x.color }}>
      <div className="stripe" style={{ background: x.color }} />
      <div className="row" style={{ gap: 12 }}>
        <div className="fd-glyph">{x.glyph}</div>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ color: x.color }}>{x.name}</h2>
          <div className="muted" style={{ fontSize: 12.5 }}>{x.tagline}</div>
        </div>
      </div>
      <div className="fd-tech-metric">
        <div className="fd-stage-value">{value}<span>{unit}</span></div>
        <div className="dim" style={{ fontSize: 11.5 }}>{foot}</div>
      </div>
      <div className="fd-tech-label">Catches</div>
      <div className="fd-tech-text">{x.catches}</div>
      <div className="fd-tech-label">How it works</div>
      <ol className="fd-steps">{x.how.map((h) => <li key={h}>{h}</li>)}</ol>
      <div className="fd-tradeoff">
        <div className="pro">＋ {x.best}</div>
        <div className="con">− {x.watch}</div>
      </div>
      <div className="fd-tech-label">On Databricks</div>
      <div className="fd-chips">{x.platform.map((p) => <span key={p} className="fd-chip">{p}</span>)}</div>
      <div className="row mt-s" style={{ gap: 8, marginTop: "auto", paddingTop: 12 }}>
        <button className="btn sm" onClick={() => go(x.route)}>See it live →</button>
        {link?.url && <a className="btn sm ghost" href={link.url} target="_blank" rel="noreferrer" title={link.path}>{"</>"} Code ↗</a>}
      </div>
    </section>
  );
}

function Venn({ rulesOnly, both, mlOnly }) {
  const R = TECH_COLORS.rules;
  const M = TECH_COLORS.ml;
  return (
    <svg viewBox="0 0 420 230" className="fd-venn">
      <circle cx="160" cy="115" r="100" fill={R} fillOpacity="0.16" stroke={R} strokeWidth="2" />
      <circle cx="260" cy="115" r="100" fill={M} fillOpacity="0.16" stroke={M} strokeWidth="2" />
      <text x="105" y="112" textAnchor="middle" className="fd-venn-n" fill={R}>{num(rulesOnly)}</text>
      <text x="105" y="134" textAnchor="middle" className="fd-venn-l">rules only</text>
      <text x="210" y="112" textAnchor="middle" className="fd-venn-n" fill="#e8edf9">{num(both)}</text>
      <text x="210" y="134" textAnchor="middle" className="fd-venn-l">both</text>
      <text x="315" y="112" textAnchor="middle" className="fd-venn-n" fill={M}>{num(mlOnly)}</text>
      <text x="315" y="134" textAnchor="middle" className="fd-venn-l">ML only</text>
      <text x="80" y="20" textAnchor="middle" className="fd-venn-t" fill={R}>Rules</text>
      <text x="340" y="20" textAnchor="middle" className="fd-venn-t" fill={M}>ML model</text>
    </svg>
  );
}

function Row({ label, scores }) {
  return (
    <>
      <div className="fd-matrix-label">{label}</div>
      {scores.map((v, i) => (
        <div key={i} className="fd-dots">
          {[1, 2, 3].map((d) => <i key={d} style={{ background: d <= v ? TECHNIQUES[i].color : undefined }} />)}
        </div>
      ))}
    </>
  );
}

const Pillar = ({ icon, title, body, proof }) => (
  <div className="fd-pillar">
    <div className="fd-pillar-icon">{icon}</div>
    <div className="fd-pillar-title">{title}</div>
    <div className="fd-pillar-body">{body}</div>
    <div className="fd-proof">In this demo: {proof}</div>
  </div>
);
