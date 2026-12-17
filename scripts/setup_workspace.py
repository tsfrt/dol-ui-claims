"""One-time, idempotent bootstrap of a workspace for a new bundle target.

Creates the schema and landing volume, the secret scope, the Zerobus producer and persona service principals with
OAuth secrets stored in the scope, and warehouse access for the personas. Prints the bundle variables for the target.

Usage: python scripts/setup_workspace.py --profile fevm-s6slm9 --catalog labstat --schema dol_ui --warehouse 67dcea64290ee158
"""

import argparse
import json

from databricks.sdk import WorkspaceClient
from databricks.sdk.errors import NotFound, ResourceAlreadyExists
from databricks.sdk.service.catalog import VolumeType
from databricks.sdk.service.iam import ComplexValue, WorkspacePermission
from databricks.sdk.service.sql import WarehouseAccessControlRequest, WarehousePermissionLevel

p = argparse.ArgumentParser()
p.add_argument("--profile", required=True)
p.add_argument("--catalog", required=True)
p.add_argument("--schema", default="dol_ui")
p.add_argument("--warehouse", required=True)
p.add_argument("--scope", default="dol_ui")
a = p.parse_args()

w = WorkspaceClient(profile=a.profile)

try:
    w.schemas.create(name=a.schema, catalog_name=a.catalog, comment="DOL UI claims integrity demo (synthetic data)")
    print(f"created schema {a.catalog}.{a.schema}")
except ResourceAlreadyExists:
    print(f"schema {a.catalog}.{a.schema} exists")
try:
    w.volumes.create(catalog_name=a.catalog, schema_name=a.schema, name="state_drops", volume_type=VolumeType.MANAGED,
                     comment="Batch files dropped by file-transfer states for Auto Loader")
    print("created volume state_drops")
except ResourceAlreadyExists:
    print("volume state_drops exists")

if a.scope not in {s.name for s in w.secrets.list_scopes()}:
    w.secrets.create_scope(a.scope)
    print(f"created secret scope {a.scope}")
existing_keys = {s.key for s in w.secrets.list_secrets(a.scope)}


def principal(name: str):
    found = list(w.service_principals.list(filter=f'displayName eq "{name}"'))
    if found:
        return found[0]
    sp = w.service_principals.create(display_name=name, active=True, entitlements=[
        ComplexValue(value="workspace-access"), ComplexValue(value="databricks-sql-access")])
    print(f"created service principal {name}")
    return sp


def oauth_secret(sp) -> str:
    return w.service_principal_secrets_proxy.create(service_principal_id=sp.id).secret


producer = principal("dol-ui-zerobus-producer")
if not {"zerobus_client_id", "zerobus_client_secret"} <= existing_keys:
    w.secrets.put_secret(a.scope, "zerobus_client_id", string_value=producer.application_id)
    w.secrets.put_secret(a.scope, "zerobus_client_secret", string_value=oauth_secret(producer))
    print("stored Zerobus producer credentials")

personas = {}
for key, name in [("persona_federal_analyst", "dol-ui-persona-federal-analyst"), ("persona_ca_analyst", "dol-ui-persona-ca-state-analyst")]:
    sp = principal(name)
    personas[key] = sp.application_id
    if key not in existing_keys:
        w.secrets.put_secret(a.scope, key, string_value=json.dumps({"client_id": sp.application_id, "client_secret": oauth_secret(sp)}))
        print(f"stored {key} credentials")
    w.warehouses.update_permissions(a.warehouse, access_control_list=[
        WarehouseAccessControlRequest(service_principal_name=sp.application_id, permission_level=WarehousePermissionLevel.CAN_USE)])

host = w.config.host.rstrip("/")
region = "us-east-1"
try:
    region = w.metastores.summary().region or region
except NotFound:
    pass
print("\nBundle variables for this target:")
print(f"      catalog: {a.catalog}")
print(f"      schema: {a.schema}")
print(f"      warehouse_id: \"{a.warehouse}\"")
print(f"      zerobus_endpoint: https://{w.get_workspace_id()}.zerobus.{region}.cloud.databricks.com")
print(f"      zerobus_principal: {producer.application_id}")
print(f"      persona_federal_principal: {personas['persona_federal_analyst']}")
print(f"      persona_ca_principal: {personas['persona_ca_analyst']}")
print(f"    workspace host: {host}")
