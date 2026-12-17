import { useState } from "react";
import { Card, Loading } from "../components/ui.jsx";
import { TECH_COLORS, num, pct, useApi } from "../lib.js";

const UC = "#ff6b4a";
const ONTO = "#fbbf24";
const SUB = { claims: "#34d399", detection: "#a78bfa", federal_intel: "#60a5fa", governance: "#f472b6" };

const WALK = [
  { tool: "question", title: "Analyst asks an agent", text: "“Which states have the most payments at risk from concurrent interstate claims?”", who: "Any agent: Genie, Claude, ChatGPT or a custom agent" },
  { tool: "ontology_search", title: "Retrieve governed context", text: "Returns the Payments at risk and Concurrent interstate claim pages, plus learned snippets that point to the metric view and the FR-04 findings.", who: "OntoRank puts modeled pages ahead of learned snippets" },
  { tool: "ontology_get_asset_info", title: "Read the assets it needs", text: "Pulls the full page text and the details of mv_ui_claims_integrity and gold_interstate_pairs: columns, comments, measures and synonyms.", who: "Only assets the caller can access" },
  { tool: "governed SQL", title: "Query as the caller", text: "Runs SQL against the metric view as the user or service principal, so ABAC row filters and PII masks apply. A CA analyst gets California only.", who: "Same numbers as the app and dashboards" },
  { tool: "answer", title: "Answer with citations", text: "Cites the pages and snippets it used, so an analyst or auditor can trace every number back to its definition.", who: "Every answer traceable to its source" },
  { tool: "ontology_submit_feedback", title: "Report what helped", text: "Tells the ontology which results it used and how useful they were; stewards see what agents rely on.", who: "Health metrics in Ontology Manager" },
  { tool: "ontology_create_page", title: "Contribute what it learned", text: "When the analyst adds a rule (“exclude claims under appeal from exposure”), the agent saves it as a draft page for the domain steward to publish.", who: "A person decides what becomes governed" },
];

export default function Context() {
  const { data, loading } = useApi("/context");
  const [open, setOpen] = useState(null);
  if (loading && !data) return <Loading h={600} />;
  if (!data) return <div className="empty">Unavailable</div>;
  const L = Object.fromEntries((data.layers || []).map((l) => [l.layer, l]));
  const total = (data.layers || []).reduce((a, l) => ({ t: a.t + l.tables, ct: a.ct + l.commented_tables, c: a.c + l.columns, cc: a.cc + l.commented_columns }), { t: 0, ct: 0, c: 0, cc: 0 });
  const o = data.objects || {};
  const mv = data.metric_views[0];
  const published = data.pages.filter((p) => p.state === "PUBLISHED").length;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Platform · Agentic context</div>
          <h1>The context layer agents reason from</h1>
          <div className="sub">
            Models can reason, but without business context they guess what “flagged” or “at risk” means. Unity Catalog governs the data and its meaning in one place, and Unity
            Ontology turns that into shared, governed context that every agent, from any vendor, retrieves and improves.
          </div>
        </div>
      </div>

      <div className="cx-hero">
        <div className="cx-quote">
          <div className="cx-quote-big"><span style={{ color: TECH_COLORS.agent }}>91%</span><span className="cx-vs">vs</span><span className="dim">45–58%</span></div>
          <div className="muted" style={{ fontSize: 12.5 }}>Business questions answered correctly by Genie with its ontology, versus two leading frontier agents, using under half the tokens.</div>
          <div className="dim" style={{ fontSize: 11 }}>Databricks enterprise benchmark with Turing, cited in the Unity Ontology launch (Dec 16, 2026)</div>
        </div>
        <Stat c={UC} label="Assets governed" value={num(total.t + o.volumes + o.functions + data.models)} foot={`${total.t} tables and views · ${o.functions} functions · ${data.models} model`} />
        <Stat c={UC} label="Columns described" value={pct(total.c ? total.cc / total.c : 0, 0)} foot={`${num(total.cc)} of ${num(total.c)} columns · ${total.ct} of ${total.t} tables`} />
        <Stat c={ONTO} label="Modeled knowledge" value={num(data.pages.length + (mv?.measures.length || 0))} foot={`${data.pages.length} pages · ${mv?.measures.length || 0} governed measures`} />
        <Stat c="#f472b6" label="Governed access" value={num(data.policies)} foot={`ABAC policies over ${num(o.tagged_columns)} tagged columns`} />
      </div>

      <div className="grid g-12 mt">
        <Card className="span-7" title="The context stack" hint="Each layer builds on the one below; one set of permissions runs through all of them">
          <div className="cx-stack-wrap">
            <div className="cx-stack">
              <Tier c={TECH_COLORS.agent} label="Agents" title="Any MCP-compatible agent"
                items={["Genie agent (this demo)", `Rule studio author · ${data.rule_author}`, "Claude, ChatGPT, custom agents"]} />
              <div className="cx-mcp">Unity Ontology MCP · ontology_search · get_asset_info · list_domains · create_page · submit_feedback</div>
              <Tier c={ONTO} label="Unity Ontology" title="Shared, ranked business context"
                items={["Modeled: domains, pages, metric views, certified assets", "Learned: snippets from queries, dashboards, BI tools", "OntoRank resolves conflicts, governed first"]} />
              <Tier c="#fb923c" label="UC semantics" title="What the data means"
                items={[`${data.pages.length} pages in “${data.domain.display_name}”`, `${data.metric_views.length} metric view · ${mv?.measures.length} measures · ${mv?.dimensions.length} dimensions`, "Synonyms, certification, domain stewards"]} />
              <Tier c={UC} label="Unity Catalog" title="Governed data and AI assets"
                items={[`${total.t} tables · ${o.volumes} volume · ${o.functions} functions · ${data.models} model`, `${num(total.cc)} column and ${total.ct} table descriptions`, `${num(o.tagged_columns)} tagged columns · ${data.policies} ABAC policies · lineage`]} />
            </div>
            <div className="cx-rail"><span>Governed once: the caller's Unity Catalog permissions apply at every layer</span></div>
          </div>
        </Card>

        <Card className="span-5" title="Two kinds of knowledge" hint="Unity Ontology blends what you define with what it learns">
          <div className="cx-kinds">
            <div className="cx-kind" style={{ "--c": "#fb923c" }}>
              <div className="cx-kind-title">Modeled</div>
              <div className="cx-kind-sub">Defined, governed and certified by people</div>
              <ul>
                <li><b>Domains</b> organize assets and knowledge, with delegated stewards</li>
                <li><b>Pages</b> define terms, rules and caveats in Markdown</li>
                <li><b>Metric views</b> are the calculation that wins</li>
                <li><b>Certified assets</b> and curated Genie agents</li>
              </ul>
              <div className="cx-kind-foot">In this demo: {data.pages.length} pages and {mv?.measures.length} measures, kept as code in <code>ontology/</code></div>
            </div>
            <div className="cx-kind" style={{ "--c": ONTO }}>
              <div className="cx-kind-title">Learned</div>
              <div className="cx-kind-sub">Built and kept current automatically</div>
              <ul>
                <li><b>Snippets</b> from query history, dashboards and metric views</li>
                <li>Definitions from <b>BI tools</b> such as Power BI</li>
                <li>Each snippet gets an <b>authority score</b> from source, use and freshness</li>
                <li>Snippets inherit the <b>permissions</b> of their source asset</li>
              </ul>
              <div className="cx-kind-foot">In this demo: every query the app, jobs and Genie agent run feeds learned context</div>
            </div>
          </div>
          <div className="cx-rank">
            <span>When they conflict</span>
            <b style={{ color: "#fb923c" }}>Modeled · certified</b><i>›</i><b style={{ color: ONTO }}>Learned · popular · fresh</b>
          </div>
        </Card>
      </div>

      <Card className="mt" title="How an agent gets its context" hint="Unity Ontology MCP tools, called by any agent; each call runs as the calling user or service principal">
        <div className="cx-walk">
          {WALK.map((s, i) => (
            <div key={s.tool} className={`cx-step ${s.tool.startsWith("ontology") ? "onto" : ""}`}>
              <div className="cx-step-n">{i + 1}</div>
              <div className="cx-tool">{s.tool}</div>
              <div className="cx-step-title">{s.title}</div>
              <div className="cx-step-text">{s.text}</div>
              <div className="cx-step-who">{s.who}</div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid g-12 mt">
        <Card className="span-8" title={<span>Ontology for this demo · <span style={{ color: TECH_COLORS.agent }}>{data.domain.display_name}</span></span>}
          hint={data.published_domain ? `${published} of ${data.pages.length} pages published to Unity Ontology` : "Defined as code in ontology/; scripts/setup_ontology.py publishes it through the Ontology Management API"}
          right={<div className="row" style={{ gap: 8 }}>
            {data.code?.ontology?.url && <a className="btn sm ghost" href={data.code.ontology.url} target="_blank" rel="noreferrer">{"</>"} Publisher ↗</a>}
            {data.links.github_ontology && <a className="btn sm" href={data.links.github_ontology} target="_blank" rel="noreferrer">ontology/ on GitHub ↗</a>}
          </div>}>
          <div className="cx-subs">
            {Object.entries(data.domain.subdomains || {}).map(([k, v]) => (
              <span key={k} className="cx-sub" style={{ "--c": SUB[k] }}><i />{k.replace("_", " ")}<span className="dim"> · {v}</span></span>
            ))}
          </div>
          <div className="cx-pages">
            {data.pages.map((p) => (
              <button key={p.slug} className={`cx-page ${open === p.slug ? "open" : ""}`} style={{ "--c": SUB[p.subdomain] || "#94a3b8" }} onClick={() => setOpen(open === p.slug ? null : p.slug)}>
                <div className="row between" style={{ alignItems: "flex-start" }}>
                  <b>{p.display_name}</b>
                  <span className={`cx-state ${(p.state || "code").toLowerCase()}`}>{p.state ? p.state.toLowerCase() : "as code"}</span>
                </div>
                <div className="cx-page-desc">{p.description}</div>
                <div className="cx-syn">{(p.synonyms || []).slice(0, 4).map((s) => <span key={s}>{s}</span>)}</div>
                {open === p.slug && <pre className="cx-body">{p.body}</pre>}
                <div className="cx-assets">{(p.assets || []).map((a) => <code key={a}>{a.replace("lakebase:", "lakebase · ")}</code>)}</div>
              </button>
            ))}
          </div>
        </Card>

        <Card className="span-4" title="Governed metric view" hint="The calculation every agent and dashboard shares"
          right={mv?.url && <a className="btn sm ghost" href={mv.url} target="_blank" rel="noreferrer">Open ↗</a>}>
          {mv && (
            <>
              <div className="mono" style={{ color: "#fdba74", marginBottom: 8 }}>{data.catalog}.{mv.name}</div>
              <div className="cx-mv-label">Measures</div>
              <div className="cx-measures">
                {mv.measures.map((m) => (
                  <div key={m.name} className="cx-measure" title={m.comment || ""}>
                    <b>{m.name}</b>
                    {m.synonyms.length > 0 && <span className="dim">aka {m.synonyms.join(", ")}</span>}
                  </div>
                ))}
              </div>
              <div className="cx-mv-label">Dimensions</div>
              <div className="cx-syn">{mv.dimensions.map((d) => <span key={d.name} title={d.comment || ""}>{d.name}</span>)}</div>
              <div className="cx-note">It reproduces the app's numbers exactly, so an agent asked for “improper payments” gets the same figure the case queue shows.</div>
            </>
          )}
        </Card>
      </div>

      <div className="grid g-12 mt">
        <Card className="span-6" title="Metadata is the raw material" hint={`Live from ${data.catalog}: share of each layer's tables and columns with descriptions`}
          right={data.code?.semantics?.url && <a className="btn sm ghost" href={data.code.semantics.url} target="_blank" rel="noreferrer">{"</>"} Publisher ↗</a>}>
          <div className="legend" style={{ marginBottom: 10 }}>
            <span><i className="cx-key" style={{ background: UC }} />Tables described</span>
            <span><i className="cx-key" style={{ background: ONTO }} />Columns described</span>
          </div>
          <div className="cx-cov">
            {["Gold", "Bronze and silver", "Federal intel", "Reference", "Model evaluation", "Metric views"].filter((k) => L[k]).map((k) => (
              <Coverage key={k} label={k} l={L[k]} />
            ))}
          </div>
          <div className="cx-note">
            Pipeline tables carry their descriptions in code; <code>publish_semantics</code> applies {data.semantics.tables} table and {data.semantics.columns} column descriptions
            from <code>ontology/semantics.yml</code> after every rebuild, because reloading a table drops them.
          </div>
        </Card>

        <Card className="span-6" title="Why it has to live in the catalog" hint="Context is as sensitive as the data it describes">
          <div className="cx-why">
            <Why icon="⛨" title="Governed once" text="Pages, snippets and metric views use the same domains, tags and permissions as the data. Lose access to a table and your agents lose the context derived from it." />
            <Why icon="⌖" title="Traceable" text="Every page, metric and snippet keeps its provenance, so stewards can verify what agents rely on and fix it at the source." />
            <Why icon="⇄" title="Any agent, any model" text="MCP tools and APIs serve Genie, coding agents, Claude, ChatGPT and custom agents the same definitions; Unity Gateway controls which can connect." />
            <Why icon="◇" title="Open and portable" text="Open-sourced in Unity Catalog OSS, with import and export in open standards (RDF, OWL, OKF), so your context isn't locked into one agent stack." />
          </div>
        </Card>
      </div>
    </>
  );
}

const Stat = ({ c, label, value, foot }) => (
  <div className="card fd-stat" style={{ "--c": c }}>
    <div className="kpi-label">{label}</div>
    <div className="fd-stat-value">{value}</div>
    <div className="kpi-foot">{foot}</div>
  </div>
);

const Tier = ({ c, label, title, items }) => (
  <div className="cx-tier" style={{ "--c": c }}>
    <div className="cx-tier-label">{label}</div>
    <div className="cx-tier-main">
      <div className="cx-tier-title">{title}</div>
      <div className="cx-tier-items">{items.map((i) => <span key={i}>{i}</span>)}</div>
    </div>
  </div>
);

function Coverage({ label, l }) {
  const t = l.tables ? l.commented_tables / l.tables : 0;
  const c = l.columns ? l.commented_columns / l.columns : 0;
  return (
    <div className="cx-cov-row">
      <div className="cx-cov-label">{label}<span className="dim"> · {l.tables}</span></div>
      <div className="cx-cov-bars">
        <div className="bar" title={`${l.commented_tables} of ${l.tables} tables described`}><span style={{ width: `${t * 100}%`, background: UC }} /></div>
        <div className="bar" title={`${l.commented_columns} of ${l.columns} columns described`}><span style={{ width: `${c * 100}%`, background: ONTO }} /></div>
      </div>
      <div className="cx-cov-num num"><span style={{ color: UC }}>{pct(t, 0)}</span> <span style={{ color: ONTO }}>{pct(c, 0)}</span></div>
    </div>
  );
}

const Why = ({ icon, title, text }) => (
  <div className="cx-why-item">
    <div className="fd-pillar-icon">{icon}</div>
    <div>
      <div style={{ fontWeight: 700, marginBottom: 3 }}>{title}</div>
      <div className="muted" style={{ fontSize: 12.5, lineHeight: 1.5 }}>{text}</div>
    </div>
  </div>
);
