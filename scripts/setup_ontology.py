"""Publish the UI Claims Integrity ontology (ontology/domain.yml and ontology/pages/*.md) to Unity Ontology.

Pages are managed as code: each run creates missing pages and updates changed ones in the target domain, matched
by display name. Asset names in front matter are expanded to catalog.schema.asset so agents can resolve them.

  # Create the domain (needs a governed tag key for it) and publish the pages
  python scripts/setup_ontology.py --profile P --catalog labstat --tag-key dol_ui_integrity
  # Publish into an existing domain, as drafts for a steward to review
  python scripts/setup_ontology.py --profile P --catalog labstat --domain <domain_id> --state DRAFT
"""

import argparse
import json
import uuid
from pathlib import Path

import yaml
from databricks.sdk import WorkspaceClient

ROOT = Path(__file__).resolve().parent.parent / "ontology"

p = argparse.ArgumentParser()
p.add_argument("--profile", default=None)
p.add_argument("--catalog", default="lanl")
p.add_argument("--schema", default="dol_ui")
p.add_argument("--domain", default="", help="Existing domain ID to publish into")
p.add_argument("--tag-key", default="", help="Governed tag key to bind a new domain to")
p.add_argument("--state", default="PUBLISHED", choices=["PUBLISHED", "DRAFT"])
p.add_argument("--prefix", default="", help="Title prefix, for publishing into a shared domain")
args = p.parse_args()

w = WorkspaceClient(profile=args.profile)
api = w.api_client


def load_page(path):
    _, front, body = path.read_text().split("---", 2)
    meta = yaml.safe_load(front)
    assets = []
    for a in meta.get("assets", []):
        assets.append(f"Lakebase `{a.split(':', 1)[1]}`" if a.startswith("lakebase:") else f"`{args.catalog}.{args.schema}.{a}`")
    body = body.strip() + "\n\n## Unity Catalog assets\n\n" + "\n".join(f"- {a}" for a in assets) + "\n"
    return {
        "display_name": f"{args.prefix}{meta['display_name']}",
        "description": meta["description"],
        "synonyms": meta.get("synonyms", []),
        "body": body,
        "state": args.state,
    }


domain_id = args.domain
if not domain_id:
    if not args.tag_key:
        raise SystemExit("Pass --domain <id> or --tag-key <governed tag key> to create the domain")
    spec = yaml.safe_load((ROOT / "domain.yml").read_text())
    existing = [d for d in api.do("GET", "/api/2.0/domains").get("domains", []) if d.get("tag_key") == args.tag_key]
    if existing:
        domain_id = existing[0]["domain_id"]
    else:
        created = api.do("POST", "/api/2.0/domains", body={
            "tag_key": args.tag_key, "draft": False, "icon": spec["icon"], "subtitle": " ".join(spec["subtitle"].split())[:280],
            "description": spec["description"].replace("`mv_", f"`{args.catalog}.{args.schema}.mv_")[:4096],
        })
        domain_id = created["domain_id"]
    print(f"domain {domain_id}")

domain = f"domains/{domain_id}"
current = {}
token = None
while True:
    query = {"filter": f'domain = "{domain}"', "page_size": 100, **({"page_token": token} if token else {})}
    resp = api.do("GET", "/api/2.0/knowledge/pages", query=query)
    current.update({pg["display_name"]: pg["name"] for pg in resp.get("pages", [])})
    token = resp.get("next_page_token")
    if not token:
        break

published = {}
for path in sorted((ROOT / "pages").glob("*.md")):
    page = load_page(path)
    name = current.get(page["display_name"])
    if name:
        api.do("PATCH", f"/api/2.0/{name}", query={"update_mask": "description,synonyms,body,state"}, body=page)
        print(f"updated {page['display_name']}")
    else:
        request_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"{domain}/{page['display_name']}"))
        name = api.do("POST", "/api/2.0/knowledge/pages", query={"request_id": request_id}, body={"domain": domain, **page})["name"]
        print(f"created {page['display_name']}")
    published[path.stem] = name
print(json.dumps({"domain": domain, "pages": published}, indent=2))
