import { useState } from "react";
import { Card, Loading } from "../components/ui.jsx";
import { TECH_COLORS, moneyShort, num, useApi } from "../lib.js";

const UC = "#ff6b4a";
const ONTO = "#34d399";
const AGENT = TECH_COLORS.agent;

const CLASSES = {
  agency: { x: 100, y: 60, label: "State agency", table: "ref_state_programs", desc: "A state workforce agency that administers UI under its own law: benefit limits, work search rules and status codes.", props: ["max weekly benefit", "work search required", "min base-period wages"] },
  claim: { x: 270, y: 200, label: "Claim", table: "gold_claims", desc: "One claimant's request for benefits from one state for one benefit year.", props: ["weekly benefit amount", "separation reason", "current status"] },
  week: { x: 100, y: 330, label: "Claim week", table: "gold_claim_weeks", desc: "A weekly certification: the claimant attests they were able, available and searching for work, and the state pays or denies.", props: ["paid amount", "work search contacts", "status"] },
  claimant: { x: 520, y: 200, label: "Claimant", table: "gold_applicant_profile", desc: "A person who files for UI, possibly in several states. PII columns are tagged and masked by Unity Catalog policy.", props: ["home state", "claim count", "total paid"] },
  link: { x: 520, y: 330, label: "Identity link", table: "gold_identity_links", desc: "A bank account, device or subnet shared by several claimants: the signature of an organized ring.", props: ["link type", "claimant count", "states"] },
  finding: { x: 770, y: 200, label: "Finding", table: "gold_check_findings", desc: "Evidence that a claimant may be fraudulent or ineligible, raised by a rule, the model, the agent or an analyst rule.", props: ["category", "amount at risk", "evidence"] },
  rule: { x: 900, y: 60, label: "Detection rule", table: "gold_rule_catalog", desc: "A codified test such as 'paid after date of death'. Each rule cites the federal source and the policy it enforces.", props: ["category", "severity", "intel source"] },
  intel: { x: 900, y: 330, label: "Federal intel source", table: "intel_*", desc: "Cross-match data: SSA Death Master File, BOP SENTRY, NDNH wages, SSA identity, Treasury Do Not Pay.", props: ["match key", "refresh cadence", "permitted use"] },
  policyDoc: { x: 640, y: 60, label: "Policy", table: "UIPLs · state law (Unity Search)", desc: "Unemployment Insurance Program Letters, 20 CFR and state statutes, indexed by Unity Search so agents can cite them.", props: ["citation", "effective date", "jurisdiction"] },
  caseFile: { x: 380, y: 60, label: "Case", table: "Lakebase · cases", desc: "An investigation an analyst owns: notes, the determination and its outcome, which become labels for the next model.", props: ["owner", "determination", "outcome"] },
};

const EDGES = [
  ["claim", "agency", "administered by", "N:1"],
  ["claim", "claimant", "filed by", "N:1"],
  ["week", "claim", "certified under", "N:1"],
  ["link", "claimant", "connects", "N:N"],
  ["finding", "claimant", "flags", "N:1"],
  ["finding", "rule", "raised by", "N:1"],
  ["rule", "intel", "matches against", "N:N"],
  ["rule", "policyDoc", "enforces", "N:1"],
  ["caseFile", "finding", "investigates", "1:N"],
];

const PAGES = [
  { title: "Improper payment", type: "Term", syn: ["overpayment", "IP"], src: "Payment Integrity Information Act · DOL ETA", body: "A payment that should not have been made or was made in the wrong amount. DOL reports the UI improper payment rate annually; fraud is one cause among several." },
  { title: "Fraud vs. ineligible", type: "Rule", syn: ["intentional misrepresentation", "eligibility issue"], src: "UI Integrity steward", body: "Fraud requires willful misrepresentation to obtain benefits. Ineligibility means a program requirement wasn't met. Agents must keep the two apart in every count and determination." },
  { title: "Concurrent interstate claim", type: "Rule", syn: ["dual state claim", "FR-04"], src: "ICON · Interstate Connection Network", body: "One claimant paid by two or more states for the same benefit week. Linked to gold_interstate_pairs and rule FR-04." },
  { title: "Base period", type: "Property of Claim", syn: ["base-period wages"], src: "State law · ref_state_programs", body: "Usually the first four of the last five completed calendar quarters. Each state sets the minimum wages that qualify; the property maps to min_base_wages." },
  { title: "Payments at risk", type: "Metric", syn: ["at-risk dollars", "exposure"], src: "Certified metric view · mv_ui_claims_integrity", body: "The governed KPI. Agents read it from the metric view instead of recomputing it, so every answer matches the dashboard." },
];

const SNIPPETS = [
  { title: "Interstate duplicates come from gold_interstate_pairs", from: "Genie agent conversations", body: "Investigators always answer two-state questions from the pairs table rather than raw claim weeks." },
  { title: "Michigan 'PEND-ADJ' means pending adjudication", from: "Pipeline state specs", body: "State status vocabularies, learned from the normalization code that maps 14 formats to one model." },
  { title: "Ring analysis starts from shared payment accounts", from: "Query history", body: "The most-run investigation queries join identity links on bank_token before device or subnet." },
  { title: "Exclude claims under appeal from recovery counts", from: "Analyst feedback · draft page", body: "Captured by ontology_create_page during an investigation and waiting for the steward to publish." },
];

const STEPS = [
  { who: "Trigger", c: "#ff4d6d", title: "A finding lands", body: "A rule, the model or a promoted analyst rule flags a claimant. The orchestrator opens a case.", tool: null },
  { who: "Triage agent", c: AGENT, title: "Understand what was flagged", body: "Pulls the Finding, Detection rule and Policy pages so it knows what the flag means and what evidence the law requires.", tool: "ontology_search" },
  { who: "Evidence agent", c: AGENT, title: "Gather evidence with governed SQL", body: "Reads table details for claims, weeks and identity links, then queries them as the investigator. Row filters and masks still apply.", tool: "ontology_get_asset_info" },
  { who: "Ring agent", c: AGENT, title: "Expand to connected claimants", body: "Follows the Identity link relationship to every claimant sharing the account or device, across states.", tool: "ontology relationships" },
  { who: "Drafting agent", c: AGENT, title: "Draft the determination", body: "Writes a recommendation that cites the policy pages and the evidence queries, separating fraud from ineligibility.", tool: "Pages + Unity Search" },
  { who: "Investigator", c: "#ffb020", title: "Review and decide", body: "Accepts, edits or rejects the recommendation in the app. The decision is stored in Lakebase as the case outcome.", tool: null },
  { who: "Every agent", c: ONTO, title: "Feed the ontology", body: "Reports which pages helped and drafts a page for any new pattern. A steward publishes it, and every agent gets it next time.", tool: "ontology_submit_feedback · ontology_create_page" },
];

const AUTOMATION = [
  { title: "Claimant self-service", agent: "Claimant assistant", ctx: "Eligibility pages per state, status vocabularies", auto: "Explains claim status and next steps in plain language", human: "Escalates disputes to staff" },
  { title: "Separation adjudication", agent: "Fact-finding agent", ctx: "Separation reason pages, state law, SIDES employer responses", auto: "Assembles fact-finding and drafts the determination", human: "Adjudicator signs" },
  { title: "Overpayment recovery", agent: "Recovery agent", ctx: "Waiver criteria, Treasury Offset Program rules, appeal status", auto: "Calculates overpayments, drafts notices, routes waivers", human: "Recovery officer approves" },
  { title: "Benefit Accuracy Measurement", agent: "QC sampling agent", ctx: "BAM methodology pages, error cause codes", auto: "Pulls samples, pre-fills audit worksheets, codes error causes", human: "QC auditor validates" },
  { title: "Federal reporting", agent: "Reporting agent", ctx: "Certified metric views, ETA 227 definitions", auto: "Produces overpayment and recovery reports from governed KPIs", human: "Program office certifies" },
  { title: "Policy Q&A for staff", agent: "Genie One", ctx: "UIPLs and state manuals in Unity Search, policy pages", auto: "Answers 'what does the law require' with citations", human: "Policy team curates pages" },
];

const ROADMAP = [
  { phase: "Phase 1", title: "Model what must be exact", items: ["UI Integrity domain with subdomains per program area", "About 25 pages: improper payment, fraud vs. ineligible, base period, able and available", "Certify the claims metric view and gold tables"] },
  { phase: "Phase 2", title: "Automate investigation", items: ["Connect investigation agents through Ontology MCP", "Learned snippets from Genie, queries and the pipeline", "Analyst feedback becomes draft pages for review"] },
  { phase: "Phase 3", title: "Expand across DOL", items: ["Adjudication, recovery, BAM and reporting agents", "Delegate stewardship to each state agency's subdomain", "Govern which agents connect with Unity Gateway"] },
];

export default function AgenticContext() {
  const platform = useApi("/platform");
  const overview = useApi("/overview");
  const [sel, setSel] = useState("claimant");
  if (!platform.data || !overview.data) {
    if (platform.loading || overview.loading) return <Loading h={600} />;
    return <div className="empty">Unavailable</div>;
  }
  const s = platform.data.stats;
  const g = platform.data.governance || {};
  const k = overview.data.kpis;
  const intel = (platform.data.intel || []).length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Platform · Agentic context</div>
          <h1>Unity Ontology: the context layer for DOL's agents</h1>
          <div className="sub">
            Agents fail on context, not intelligence. They don't know what "improper payment" means to DOL, which table answers an interstate question, or which UIPL applies.
            Unity Catalog governs the data; Unity Ontology, built into it, governs the meaning. Together they let every agent work from the same definitions, under the same permissions.
          </div>
        </div>
        <div className="ac-badges">
          <span className="badge" style={{ color: ONTO, borderColor: `${ONTO}55` }}>Unity Ontology · announced Dec 16, 2026</span>
          <span className="badge">Blueprint for DOL · not configured in this workspace</span>
        </div>
      </div>

      <Card title="The context stack" hint="Each layer builds on the one below; agents query the top through MCP and receive ranked, permission-filtered context">
        <div className="ac-stack">
          <Layer c={AGENT} name="Agents" what="Genie One and Genie Code use the ontology automatically. Investigation agents, Claude, ChatGPT and Copilot connect through Ontology MCP; Unity Gateway governs which ones can."
            proof="Genie agent in Agent mode · Rule studio author" items={["Genie agents", "Custom agents", "Claude · ChatGPT · Copilot", "Unity Gateway"]} />
          <Layer c={ONTO} name="Unity Ontology" what="OntoRank merges modeled and learned knowledge, ranks governed definitions first, and returns only what the caller is allowed to see."
            proof="Modeled > learned when they conflict" items={["Domains", "Pages · classes, properties, relationships", "Metric views", "Learned snippets", "OntoRank"]} />
          <Layer c="#a78bfa" name="Governance and metadata" what="Tags, ABAC policies, comments, certification and lineage. Context derived from an asset inherits that asset's permissions."
            proof={`${num(g.tagged_columns)} tagged columns · 5 ABAC policies · ${num(g.principals)} entitled principals`} items={["Governed tags", "Row filters and masks", "Lineage", "Certification"]} />
          <Layer c={UC} name="Data and AI assets" what="Claims, weekly certifications, federal intel, findings, the fraud model and the Genie agent, all registered in one catalog."
            proof={`${num(s.claims)} claims · ${intel} intel sources · ${num(s.rule_findings + s.ml_findings + s.agent_findings)} findings`} items={["Delta tables", "Metric view", "UC model", "Volumes", "Lakebase"]} />
        </div>
      </Card>

      <div className="grid g-12 mt">
        <Card className="span-8" title="A DOL ontology, grounded in this demo's tables" hint="Typed pages: each class maps to a Unity Catalog table; relationships carry cardinality. Click a class.">
          <Graph sel={sel} setSel={setSel} />
        </Card>
        <Card className="span-4" title={<span style={{ color: ONTO }}>{CLASSES[sel].label}</span>} hint="Class page">
          <div className="ac-class">
            <div className="ac-class-desc">{CLASSES[sel].desc}</div>
            <div className="fd-tech-label">Maps to</div>
            <code className="ac-code">{CLASSES[sel].table.includes("·") ? CLASSES[sel].table : `labstat.dol_ui.${CLASSES[sel].table}`}</code>
            <div className="fd-tech-label">Properties</div>
            <div className="fd-chips">{CLASSES[sel].props.map((p) => <span key={p} className="ac-chip">{p}</span>)}</div>
            <div className="fd-tech-label">Relationships</div>
            <div className="ac-rels">
              {EDGES.filter(([a, b]) => a === sel || b === sel).map(([a, b, l, card]) => (
                <div key={a + b} className="ac-rel" onClick={() => setSel(a === sel ? b : a)}>
                  <b>{CLASSES[a].label}</b> <span className="dim">{l}</span> <b>{CLASSES[b].label}</b> <span className="ac-card">{card}</span>
                </div>
              ))}
            </div>
            <div className="ac-note">An agent that asks "who is connected to this claimant?" follows these relationships instead of guessing joins.</div>
          </div>
        </Card>
      </div>

      <Card className="mt" title="Two kinds of knowledge, one ranking" hint="Stewards model the small set of definitions that must be exact; the ontology learns the long tail from how people and agents work">
        <div className="ac-know">
          <div>
            <div className="ac-know-head" style={{ color: ONTO }}>Modeled knowledge · Pages and metric views <span className="badge">governed, ranked first</span></div>
            <div className="ac-pages">
              {PAGES.map((p) => (
                <div key={p.title} className="ac-page">
                  <div className="row between"><b>{p.title}</b><span className="ac-type">{p.type}</span></div>
                  <div className="ac-page-body">{p.body}</div>
                  <div className="row wrap" style={{ gap: 4 }}>{p.syn.map((x) => <span key={x} className="ac-syn">{x}</span>)}</div>
                  <div className="dim" style={{ fontSize: 11 }}>{p.src}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="ac-rank">
            <div className="ac-rank-label">OntoRank</div>
            <div className="ac-rank-bar" />
            <div className="ac-rank-sub">certification · authorship · usage · freshness</div>
          </div>
          <div>
            <div className="ac-know-head" style={{ color: "#94a3b8" }}>Learned knowledge · Snippets <span className="badge">automatic, inherits permissions</span></div>
            <div className="ac-pages">
              {SNIPPETS.map((p) => (
                <div key={p.title} className="ac-page learned">
                  <b>{p.title}</b>
                  <div className="ac-page-body">{p.body}</div>
                  <div className="dim" style={{ fontSize: 11 }}>Learned from {p.from}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card className="mt" stripe={AGENT} title="Automating the case investigation" hint={`Today ${num(k.flagged)} flagged claimants wait for an analyst. With shared context, agents do the evidence work and analysts make the call.`}>
        <div className="ac-steps">
          {STEPS.map((st, i) => (
            <div key={st.title} className="ac-step" style={{ "--c": st.c }}>
              <div className="ac-step-n">{i + 1}</div>
              <div className="ac-step-who">{st.who}</div>
              <div className="ac-step-title">{st.title}</div>
              <div className="ac-step-body">{st.body}</div>
              {st.tool && <code className="ac-tool">{st.tool}</code>}
            </div>
          ))}
        </div>
        <div className="ac-loop">
          <span>Every decision improves the next one</span>
          <span className="dim">Outcomes become model labels · feedback ranks pages · new patterns become rules</span>
        </div>
      </Card>

      <Card className="mt" title="Expanding business automation across DOL" hint="The same ontology serves every program agent, so a definition fixed once is fixed everywhere">
        <div className="ac-auto">
          {AUTOMATION.map((a) => (
            <div key={a.title} className="ac-auto-card">
              <div className="ac-auto-title">{a.title}</div>
              <div className="ac-auto-agent">✦ {a.agent}</div>
              <dl className="ac-dl">
                <dt>Context</dt><dd>{a.ctx}</dd>
                <dt>Automates</dt><dd>{a.auto}</dd>
                <dt>Human</dt><dd>{a.human}</dd>
              </dl>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid g-12 mt">
        <Card className="span-6" title="Context is governed like data" hint="One permission model for tables, pages and snippets">
          <div className="ac-gov">
            <GovRow icon="⛨" title="Permissions flow through" body="A CA EDD analyst's agent sees California context only, just as row filters return only California claims to that persona in this demo. Lose access to a table and the snippets derived from it disappear." />
            <GovRow icon="⌕" title="Every answer is traceable" body="Pages and snippets keep their provenance, so an investigator can see which definition and which source an agent relied on." />
            <GovRow icon="⇄" title="Agents are controlled centrally" body="Unity Gateway decides which agents and models can connect. A read-only MCP policy removes the write tools for untrusted agents." />
            <GovRow icon="✓" title="Humans own the truth" body="Agents can only draft pages. Stewards in each subdomain review and publish, so no agent changes an official definition on its own." />
          </div>
        </Card>
        <Card className="span-6" title="Open, so DOL owns its context" hint="No lock-in to one model, agent or vendor">
          <div className="ac-mcp">
            {[["ontology_search", "Ranked pages and snippets for a question"], ["ontology_get_asset_info", "Full page, table columns or notebook"], ["ontology_list_domains", "Domains the caller can access"], ["ontology_create_page", "Save a learned rule as a draft"], ["ontology_submit_feedback", "Report which context helped"]].map(([t, d]) => (
              <div key={t} className="ac-mcp-row"><code>{t}</code><span>{d}</span></div>
            ))}
          </div>
          <div className="fd-chips" style={{ marginTop: 12 }}>
            {["Ontology MCP", "Ontology Management API", "RDF and OWL import/export", "Open source in Unity Catalog OSS", "Ontology as code in CI"].map((x) => <span key={x} className="ac-chip">{x}</span>)}
          </div>
          <div className="ac-note">The ontology can live in this repo next to the bundle: pages as Markdown, reviewed by pull request, published by the same GitHub Actions that deploy the app.</div>
        </Card>
      </div>

      <Card className="mt" title="Path to production at DOL" hint="Start with the definitions that must be exact, then widen">
        <div className="ac-road">
          {ROADMAP.map((r, i) => (
            <div key={r.phase} className="ac-phase">
              <div className="ac-phase-n">{r.phase}</div>
              <div className="ac-phase-title">{r.title}</div>
              <ul>{r.items.map((x) => <li key={x}>{x}</li>)}</ul>
              {i < ROADMAP.length - 1 && <div className="ac-phase-arrow">→</div>}
            </div>
          ))}
        </div>
        <div className="dim" style={{ fontSize: 12, marginTop: 12 }}>
          Payments at risk in this demo today: <b style={{ color: "#ffb020" }}>{moneyShort(k.at_risk)}</b> across {num(k.flagged)} flagged claimants. Sources: Databricks, "Introducing Unity Ontology" (Dec 16, 2026) and the Unity Ontology documentation.
        </div>
      </Card>
    </>
  );
}

const Layer = ({ c, name, what, proof, items }) => (
  <div className="ac-layer" style={{ "--c": c }}>
    <div className="ac-layer-name">{name}</div>
    <div className="ac-layer-what">{what}</div>
    <div className="ac-layer-items">{items.map((x) => <span key={x}>{x}</span>)}</div>
    <div className="ac-layer-proof">In this demo: {proof}</div>
  </div>
);

const GovRow = ({ icon, title, body }) => (
  <div className="ac-gov-row">
    <div className="fd-pillar-icon" style={{ color: ONTO, background: `${ONTO}1a`, borderColor: `${ONTO}55` }}>{icon}</div>
    <div><b>{title}</b><div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>{body}</div></div>
  </div>
);

function Graph({ sel, setSel }) {
  const near = new Set(EDGES.filter(([a, b]) => a === sel || b === sel).flatMap(([a, b]) => [a, b]));
  return (
    <svg viewBox="0 0 1000 380" className="ac-graph">
      <defs>
        <marker id="ac-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#5d6a8c" />
        </marker>
      </defs>
      {EDGES.map(([a, b, l, card]) => {
        const A = CLASSES[a];
        const B = CLASSES[b];
        const on = a === sel || b === sel;
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const len = Math.hypot(dx, dy);
        const pad = 72;
        const x1 = A.x + (dx / len) * pad;
        const y1 = A.y + (dy / len) * 26;
        const x2 = B.x - (dx / len) * pad;
        const y2 = B.y - (dy / len) * 26;
        return (
          <g key={a + b} opacity={on ? 1 : 0.45}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={on ? ONTO : "#2a3a66"} strokeWidth={on ? 2 : 1.5} markerEnd="url(#ac-arrow)" />
            <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 5} textAnchor="middle" className="ac-edge">{l} · {card}</text>
          </g>
        );
      })}
      {Object.entries(CLASSES).map(([id, n]) => {
        const on = id === sel;
        const doc = n.table.includes("·");
        return (
          <g key={id} className="ac-node" onClick={() => setSel(id)} opacity={on || near.has(id) ? 1 : 0.7}>
            <rect x={n.x - 70} y={n.y - 23} width="140" height="46" rx="11" fill={on ? `${ONTO}33` : "#0f1730"} stroke={on ? ONTO : doc ? "#5d6a8c" : `${ONTO}66`} strokeDasharray={doc ? "4 3" : undefined} strokeWidth={on ? 2 : 1.2} />
            <text x={n.x} y={n.y - 3} textAnchor="middle" className="ac-node-label">{n.label}</text>
            <text x={n.x} y={n.y + 13} textAnchor="middle" className="ac-node-table">{doc ? n.table.split(" ·")[0] : n.table}</text>
          </g>
        );
      })}
    </svg>
  );
}
