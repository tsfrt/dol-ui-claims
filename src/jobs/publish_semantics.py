"""Publish the schema's semantic layer from ontology/: table and column comments, then governed metric views.

Runs at the end of every rebuild because seed and training jobs overwrite their tables, which drops comments.
Agents (Genie, the Rule studio author, and any agent using Unity Ontology) read this metadata as context.
"""

import argparse
from pathlib import Path

import yaml
from pyspark.sql import SparkSession

parser = argparse.ArgumentParser()
parser.add_argument("--catalog", default="lanl")
parser.add_argument("--schema", default="dol_ui")
parser.add_argument("--ontology_path", required=True)
args, _ = parser.parse_known_args()
T = f"{args.catalog}.{args.schema}"
root = Path(args.ontology_path)
spark = SparkSession.builder.getOrCreate()


def lit(text):
    return "'" + " ".join(str(text).split()).replace("\\", "\\\\").replace("'", "\\'") + "'"


existing = {r.tableName for r in spark.sql(f"SHOW TABLES IN {T}").collect()}
tables = columns = 0
for table, spec in yaml.safe_load((root / "semantics.yml").read_text())["tables"].items():
    if table not in existing:
        print(f"skip {table}: not built yet")
        continue
    spark.sql(f"COMMENT ON TABLE {T}.{table} IS {lit(spec['comment'])}")
    tables += 1
    present = {c.name for c in spark.table(f"{T}.{table}").schema}
    for col, text in (spec.get("columns") or {}).items():
        if col in present:
            spark.sql(f"ALTER TABLE {T}.{table} ALTER COLUMN `{col}` COMMENT {lit(text)}")
            columns += 1
print(f"commented {tables} tables and {columns} columns")

for path in sorted((root / "metric_views").glob("*.yml")):
    name = f"{T}.mv_{path.stem}"
    body = path.read_text().replace("{T}", T)
    spark.sql(f"CREATE OR REPLACE VIEW {name} WITH METRICS LANGUAGE YAML AS $$\n{body}\n$$")
    print(f"published metric view {name}")
