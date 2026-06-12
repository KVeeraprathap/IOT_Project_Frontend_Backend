# BMS_V1 API Contract for Frontend Developers

**Last verified:** 2026-06-12 against `backend/api/` routes

This document is your complete reference for building the BMS frontend. Every endpoint, path, parameter, and response shape is current and tested. You only need this file — no need to read the system walkthrough or architecture docs.

---

## Before You Start: Auth & Base URL

### Authentication
- **Cookies, not Bearer tokens.** Every request automatically sends cookies (HttpOnly, set by the API during login).
- **Axios:** use `withCredentials: true`  
- **Fetch:** use `credentials: 'include'`  
- **CORS:** configured for your origin (dev: `localhost:3000`/`localhost:5173`, demo: `.innowellgroup.com`).
- **Demo mode:** no auth required yet — build with credentials on from day one anyway.

### Base URL
- **Demo:** `http://localhost:8008`  
- **Live:** `https://api.example.com`

All paths below are relative to the base URL.

### Error Response Format
Standard HTTP status codes + FastAPI error body:

```json
{
  "detail": "human-readable error message"
}
```

Common codes:
- **404:** the resource doesn't exist (node not found, floor not found, sensor not found).
- **403:** you don't have permission to see this (only if you're a non-Admin with scope filtering enabled).
- **400:** bad request (invalid query param, malformed date, missing field).
- **422:** validation failed (field type mismatch, required field missing).

### About "Scopes" (READ THIS)

A **scope** is any structural node: a site, building, floor, system, or section. When you call scope endpoints (e.g., `GET /api/scopes/{node_uid}/consumption`), the API:

1. **Fans out** in Neo4j: finds every sensor under that node (spatial tree, asset tree, or factory tree).
2. **Sums their readings:** aggregates the pre-computed rollups — **never** re-sums raw data.
3. **Returns one number** (or a time series of numbers).

So if your screen says "show me the energy consumption for Building 2," you:
- Pass the building's `uid`.
- Get back the total across all floors, spaces, equipment, and sensors under it.

---

## Structure: Create (Write to Graph)

### Create Client (Organization)

```
POST /api/spatial/clients
```

**Requires:** `GROUP_MANAGE` capability (Admins only in most deployments)

**Request body:**
```json
{
  "uid": "CMP_acme_corp_a1b2",
  "name": "ACME Corp",
  "code": "acme"
}
```

**Response (201):**
```json
{
  "uid": "CMP_acme_corp_a1b2",
  "name": "ACME Corp",
  "code": "acme",
  "created_at": "2026-06-12T10:30:00",
  "updated_at": "2026-06-12T10:30:00"
}
```

**Path params:** none  
**Query params:** none  
**What it's for:** start a new organization (the top-level container for sites).

---

### Create Site

```
POST /api/spatial/sites
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "SITE_dhaka_plant_a1b2",
  "name": "Dhaka Plant",
  "code": "dhaka",
  "parent_uid": "CMP_acme_corp_a1b2"
}
```

**Response (201):**
```json
{
  "uid": "SITE_dhaka_plant_a1b2",
  "name": "Dhaka Plant",
  "code": "dhaka",
  "created_at": "2026-06-12T10:30:00",
  "updated_at": "2026-06-12T10:30:00"
}
```

**Path params:** none  
**Query params:** none  
**Required:** `parent_uid` must be the `uid` of an existing Client (404 if it doesn't exist).  
**What it's for:** create a site under an organization.

---

### Create Building

```
POST /api/spatial/buildings
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "BLD_dhaka_1_a1b2",
  "name": "Building 1",
  "code": "bld-1",
  "parent_uid": "SITE_dhaka_plant_a1b2"
}
```

**Response (201):** same shape as site.

**What it's for:** create a building under a site.

---

### Create Floor

```
POST /api/spatial/floors
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "FLR_dhaka_1_GF_a1b2",
  "name": "Ground Floor",
  "code": "GF",
  "parent_uid": "BLD_dhaka_1_a1b2"
}
```

**Response (201):** same shape.

**What it's for:** create a floor under a building.

---

### Create Space (Optional Sub-Floor Level)

```
POST /api/spatial/spaces
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "SPA_dhaka_1_GF_lobby_a1b2",
  "name": "Lobby",
  "code": "lobby",
  "parent_uid": "FLR_dhaka_1_GF_a1b2"
}
```

**Response (201):** same shape.

**What it's for:** divide a floor into spaces (optional — use if you want sub-floor sections).

---

### Create SubSpace (Optional Further Subdivision)

```
POST /api/spatial/subspaces
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "SSPA_dhaka_1_GF_lobby_north_a1b2",
  "name": "Lobby North",
  "code": "lobby-n",
  "parent_uid": "SPA_dhaka_1_GF_lobby_a1b2"
}
```

**Response (201):** same shape.

**What it's for:** subdivide a space further (optional — the UI rarely needs this).

---

### Create System (Asset Tree)

```
POST /api/asset/systems
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "SYS_chiller_a1b2",
  "name": "Chiller System",
  "code": "chiller",
  "parent_uid": "SUSY_hvac_systems_a1b2"
}
```

**Response (201):** same shape.

**What it's for:** create a system under a supersystem (the asset tree for mechanical/electrical equipment).

---

### Create SubSystem

```
POST /api/asset/subsystems
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "SUBS_chiller_compressor_a1b2",
  "name": "Compressor",
  "code": "compressor",
  "parent_uid": "SYS_chiller_a1b2"
}
```

**Response (201):** same shape.

**What it's for:** create a subsystem under a system.

---

### Create Equipment

```
POST /api/asset/equipment
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "EQP_boiler_1_a1b2",
  "name": "Boiler 1",
  "code": "boiler-1",
  "equipment_type": "Boiler",
  "parent_uid": "SUBS_heating_a1b2"
}
```

**Response (201):**
```json
{
  "uid": "EQP_boiler_1_a1b2",
  "name": "Boiler 1",
  "code": "boiler-1",
  "created_at": "2026-06-12T10:30:00",
  "updated_at": "2026-06-12T10:30:00"
}
```

**Path params:** none  
**Query params:** none  
**equipment_type** options (case-sensitive): `Boiler`, `AHU`, `Generator`, `SolarInverter`, `BMSPanel`, `UPSInverter`, `ElectricalPanel`.  
**What it's for:** create a physical piece of equipment under a subsystem.

---

### Create Device

```
POST /api/asset/devices
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "DEV_boiler_1_controller_a1b2",
  "name": "Controller 1",
  "code": "ctrl-1",
  "parent_uid": "EQP_boiler_1_a1b2"
}
```

**Response (201):** same shape.

**What it's for:** optional controller host under equipment (rarely used).

---

### Create Sensor

```
POST /api/asset/sensors
```

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "name": "Boiler Outlet Temp",
  "code": "outlet-temp",
  "location_uid": "FLR_dhaka_1_GF_a1b2",
  "asset_parent_uid": "EQP_boiler_1_a1b2",
  "machine_uid": null,
  "client_id": 20250601,
  "sensor_id": 11,
  "sensor_type": "EM",
  "meter_type": "energy_consumption",
  "unit": "kWh"
}
```

**Response (201):**
```json
{
  "sensor": {
    "uid": "SEN_dhaka_1_boiler_temp_a1b2",
    "name": "Boiler Outlet Temp",
    "code": "outlet-temp",
    "client_id": 20250601,
    "sensor_id": 11,
    "sensor_type": "EM",
    "meter_type": "energy_consumption",
    "unit": "kWh",
    "created_at": "2026-06-12T10:30:00",
    "updated_at": "2026-06-12T10:30:00"
  },
  "asset_parent_uid": "EQP_boiler_1_a1b2",
  "location_uid": "FLR_dhaka_1_GF_a1b2",
  "factory_anchors": [],
  "complete": true
}
```

**Path params:** none  
**Query params:** none  
**Required fields:**
- `location_uid` — where the sensor physically is (any floor/space/building/site).
- `sensor_type` — code from the MQTT feed (e.g., `EM`, `WM`, `TP`).

**Optional fields:**
- `asset_parent_uid` — equipment/device it monitors; omit if unfiled (can be added later).
- `machine_uid` — production line/machine it observes; omit if not used.
- `client_id`, `sensor_id` — from the telemetry source (optional if not ingesting MQTT yet).

**What it's for:** register a meter/sensor. The `complete` flag indicates it has both an asset parent AND a location (relaxed — location is always required, asset parent is optional).

---

## Structure: Read (Query Graph)

### List Root Spatial Nodes (Entry Point)

```
GET /api/spatial/roots
```

**Requires:** `METER_VIEW` capability

**Query params:** none

**Response (200):**
```json
{
  "roots": [
    {
      "uid": "CMP_acme_corp_a1b2",
      "name": "ACME Corp",
      "level": "Client",
      "child_count": 3
    },
    {
      "uid": "CMP_other_company_x2y3",
      "name": "Other Company",
      "level": "Client",
      "child_count": 1
    }
  ]
}
```

**What it's for:** the dashboard's entry point — shows which organizations exist so the user can pick one to drill into.

---

### Get Children of a Spatial Node

```
GET /api/spatial/nodes/{uid}/children
```

**Path params:**
- `uid` (string, required) — the parent node's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "parent": "SITE_dhaka_plant_a1b2",
  "children": [
    {
      "uid": "BLD_dhaka_1_a1b2",
      "name": "Building 1",
      "level": "Building",
      "child_count": 4
    },
    {
      "uid": "BLD_dhaka_2_a1b2",
      "name": "Building 2",
      "level": "Building",
      "child_count": 5
    }
  ]
}
```

**What it's for:** drill down one level in the spatial tree. Keep calling this with each child's `uid` until you reach floors.

---

### Get Buildings Under a Site

```
GET /api/spatial/sites/{uid}/buildings
```

**Path params:**
- `uid` (string, required) — the site's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "buildings": [
    {
      "uid": "BLD_dhaka_1_a1b2",
      "name": "Building 1",
      "code": "bld-1",
      "created_at": "2026-06-01T08:00:00",
      "updated_at": "2026-06-01T08:00:00"
    }
  ]
}
```

**What it's for:** specialized read for sites (alternative to the generic children endpoint if you prefer a fixed tree shape).

---

### Get All Sensors Under a Site

```
GET /api/spatial/sites/{uid}/sensors
```

**Path params:**
- `uid` (string, required) — the site's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "scope": "SITE_dhaka_plant_a1b2",
  "sensor_uids": ["SEN_dhaka_1_boiler_temp_a1b2", "SEN_dhaka_1_chiller_temp_a1b2"],
  "count": 2
}
```

**What it's for:** quick fan-out to get all sensors under a site (for a site-level dashboard).

---

### Get All Sensors Under a Floor (With Placement)

```
GET /api/spatial/floors/{uid}/sensors
```

**Path params:**
- `uid` (string, required) — the floor's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "floor": "FLR_dhaka_1_GF_a1b2",
  "count": 5,
  "sensors": [
    {
      "uid": "SEN_dhaka_1_boiler_temp_a1b2",
      "name": "Boiler Outlet Temp",
      "meter_type": "energy_consumption",
      "unit": "kWh",
      "x": 450.5,
      "y": 230.2,
      "placed": true
    },
    {
      "uid": "SEN_dhaka_1_unfiled_sensor_a1b2",
      "name": "SEN_dhaka_1_unfiled_sensor_a1b2",
      "meter_type": "EM",
      "unit": null,
      "x": null,
      "y": null,
      "placed": false
    }
  ]
}
```

**What it's for:** floor view — get every sensor on this floor WITH their 2D placement coordinates (x, y; null if not yet placed).

---

### Get All Sensors Under a System

```
GET /api/asset/systems/{uid}/sensors
```

**Path params:**
- `uid` (string, required) — the system's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "scope": "SYS_chiller_a1b2",
  "sensor_uids": ["SEN_chiller_outlet_temp_a1b2"],
  "count": 1
}
```

**What it's for:** get all sensors filed under an equipment system (asset tree).

---

### Get All Sensors Under a Section/Line

```
GET /api/factory/sections/{uid}/sensors
```

**Path params:**
- `uid` (string, required) — the section's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "scope": "SEC_line_1_a1b2",
  "sensor_uids": ["SEN_line_1_energy_a1b2", "SEN_line_1_power_a1b2"],
  "count": 2
}
```

**What it's for:** get all sensors monitored by a production line/section (factory tree).

---

### Get Asset Intelligence (Metadata for One Node)

```
GET /api/assets/{uid}/intelligence
```

**Path params:**
- `uid` (string, required) — any node's `uid` (sensor, equipment, system, floor, etc.).

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "uid": "EQP_boiler_1_a1b2",
  "kind": "Boiler",
  "labels": ["Node", "SystemsNode", "Equipment", "Boiler"],
  "is_sensor": false,
  "name": "Boiler 1",
  "code": "boiler-1",
  "created_at": "2026-06-01T08:00:00",
  "updated_at": "2026-06-01T08:00:00",
  "created_by": null,
  "identity": null,
  "parent": {
    "uid": "SUBS_heating_a1b2",
    "name": "Heating Subsystem",
    "kind": "SubSystem"
  },
  "located_floors": [
    {
      "uid": "FLR_dhaka_1_GF_a1b2",
      "name": "Ground Floor",
      "path": [
        {"level": "Client", "name": "ACME Corp", "uid": "CMP_acme_corp_a1b2"},
        {"level": "Site", "name": "Dhaka Plant", "uid": "SITE_dhaka_plant_a1b2"},
        {"level": "Building", "name": "Building 1", "uid": "BLD_dhaka_1_a1b2"},
        {"level": "Floor", "name": "Ground Floor", "uid": "FLR_dhaka_1_GF_a1b2"}
      ]
    }
  ],
  "floors_derived": false,
  "equipment": {
    "count": 0,
    "items": []
  },
  "sensors_under": {
    "count": 2,
    "items": [
      {"uid": "SEN_boiler_1_outlet_a1b2", "sensor_type": "EM", "meter_type": "energy_consumption", "floor_uid": "FLR_dhaka_1_GF_a1b2"}
    ]
  }
}
```

**What it's for:** a read-only details view for any node. Get its identity, parent, located floors, and all descendant equipment/sensors. Use this for a "node details" modal.

---

## Sensor Placement & Floor Plans (Read/Write)

### Set Sensor Placement (2D Floor Position)

```
PUT /api/sensors/{uid}/placement
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "floor_uid": "FLR_dhaka_1_GF_a1b2",
  "x": 450.5,
  "y": 230.2
}
```

**Response (200):**
```json
{
  "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "floor_uid": "FLR_dhaka_1_GF_a1b2",
  "x": 450.5,
  "y": 230.2
}
```

**What it's for:** drag a sensor icon on the floor map and save its 2D coordinates. The floor view (T7) uses these to show where each sensor sits.

---

### Upload Floor Plan

```
POST /api/floors/{floor_uid}/plan
```

**Path params:**
- `floor_uid` (string, required) — the floor's `uid`.

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Request:** multipart form data

```
Content-Type: multipart/form-data

file: <binary DXF or PNG/JPG/SVG image>
```

**Response (200):**
```json
{
  "floor_uid": "FLR_dhaka_1_GF_a1b2",
  "filename": "ground-floor.dxf",
  "content_type": "image/vnd.dxf",
  "size_bytes": 45678
}
```

**What it's for:** upload the floor's blueprint (DXF drawing or raster image) so the floor view can render it as a backdrop.

---

### Download Floor Plan

```
GET /api/floors/{floor_uid}/plan
```

**Path params:**
- `floor_uid` (string, required) — the floor's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):** streams the raw file bytes with:
- `Content-Type` — the uploaded content-type (e.g., `image/vnd.dxf`, `image/png`).
- `Content-Disposition` — `inline; filename="..."`  (so a browser renders images directly).
- `X-Plan-Filename` — the original filename (custom header).
- `X-Plan-Size` — the file size in bytes (custom header, lets you check size without downloading).

**What it's for:** load the floor's blueprint image into the floor editor or floor view. Use the `X-Plan-*` headers if you need metadata without the full download.

---

### Get Floor Plan Metadata

```
GET /api/floors/{floor_uid}/plan/meta
```

**Path params:**
- `floor_uid` (string, required) — the floor's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "floor_uid": "FLR_dhaka_1_GF_a1b2",
  "has_plan": true,
  "filename": "ground-floor.dxf",
  "content_type": "image/vnd.dxf",
  "size_bytes": 45678,
  "uploaded_at": "2026-06-01T12:00:00"
}
```

Or if no plan:
```json
{
  "floor_uid": "FLR_dhaka_1_GF_a1b2",
  "has_plan": false
}
```

**What it's for:** cheap check — "does this floor have a plan?" without downloading the bytes. Use before trying to render.

---

## Telemetry: Per-Sensor (Measurements & Live Values)

### Get Sensor Consumption Series (Historical)

```
GET /api/sensors/{uid}/consumption
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:**
- `grain` (string, optional, default `hour`) — time bucket: `hour`, `day`, `month`, or `year`.
- `from` (string, optional) — start date/time, ISO 8601 format (e.g., `2026-06-01` or `2026-06-01T10:30:00`).
- `to` (string, optional) — end date/time, ISO 8601 format.

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "grain": "hour",
  "count": 48,
  "series": [
    {
      "ts": "2026-06-01T00:00:00",
      "consumption": 12.5,
      "min": 11.2,
      "max": 14.8,
      "cumulative_end": 1234.5,
      "anomaly": false,
      "gap": false
    },
    {
      "ts": "2026-06-01T01:00:00",
      "consumption": 13.2,
      "min": 12.5,
      "max": 15.2,
      "cumulative_end": 1247.7,
      "anomaly": false,
      "gap": false
    }
  ]
}
```

**What it's for:** draw a chart showing a sensor's consumption over time (the X-axis is time, Y-axis is consumption per hour/day/etc.).

---

### Get Sensor Period Total (vs Previous Period)

```
GET /api/sensors/{uid}/consumption/total
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:**
- `period` (string, optional, default `month`) — `today`, `month`, or `year`.
- `compare` (string, optional, fixed to `prev`) — compare to the previous equal-length period.

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "period": "month",
  "consumption": 8234.5,
  "prev": 7856.2,
  "delta_pct": 4.81
}
```

**What it's for:** show "this month's consumption is 8234.5 kWh, up 4.81% from last month."

---

### Get Sensor Latest Live Value

```
GET /api/sensors/{uid}/latest
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:** none

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "cumulative": 1247.7,
  "params": {
    "power_factor": 0.95,
    "frequency": 50.0
  },
  "ts": "2026-06-12T14:35:42",
  "ts_epoch": 1718189742,
  "anomaly": false,
  "meter_type": "energy_consumption",
  "unit": "kWh"
}
```

**What it's for:** the most recent reading from the meter (real-time or near-real-time). Use for status displays, current-value widgets.

---

## Telemetry: Scope (Fan-Out + Sum)

### Get Scope Consumption Series

```
GET /api/scopes/{node_uid}/consumption
```

**Path params:**
- `node_uid` (string, required) — any scope node `uid` (site, building, floor, system, section, etc.).

**Query params:**
- `grain` (string, optional, default `hour`) — `hour`, `day`, `month`, or `year`.
- `from` (string, optional) — start date/time, ISO 8601.
- `to` (string, optional) — end date/time, ISO 8601.
- `compare` (string, optional) — if `prev`, also returns the previous period's total + delta %.

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "scope": "SITE_dhaka_plant_a1b2",
  "grain": "hour",
  "sensor_count": 12,
  "total": 2456.8,
  "series": [
    {
      "ts": "2026-06-01T00:00:00",
      "consumption": 48.2,
      "count": 12,
      "bool_or": false
    },
    {
      "ts": "2026-06-01T01:00:00",
      "consumption": 51.3,
      "count": 12,
      "bool_or": false
    }
  ],
  "prev": 2234.5,
  "delta_pct": 9.95
}
```

**What it's for:** site/building/floor-level consumption chart. The API automatically fans out to all sensors under that scope and sums their readings.

---

### Get Scope Summary (Per Utility)

```
GET /api/scopes/{node_uid}/summary
```

**Path params:**
- `node_uid` (string, required) — any scope node `uid`.

**Query params:**
- `grain` (string, optional, default `year`) — `hour`, `day`, `month`, or `year` (typically `year` for "all-time").

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "scope": "SITE_dhaka_plant_a1b2",
  "grain": "year",
  "summary": [
    {
      "meter_type": "energy_consumption",
      "total_or_avg": 28456.8,
      "agg": "SUM",
      "unit": "kWh",
      "sensor_count": 8
    },
    {
      "meter_type": "water_consumption",
      "total_or_avg": 12345.2,
      "agg": "SUM",
      "unit": "m³",
      "sensor_count": 3
    }
  ]
}
```

**What it's for:** summary cards showing "total energy: 28,457 kWh", "total water: 12,345 m³", etc. — grouped by utility type.

---

### Get Scope Live Markers (Sensors + Values + Placement)

```
GET /api/scopes/{node_uid}/live
```

**Path params:**
- `node_uid` (string, required) — any scope node `uid`.

**Query params:**
- `meter_type` (string, optional) — filter to one meter type (e.g., `EM`, `WM`). Omit to get all.

**Requires:** `METER_VIEW`

**Response (200):**
```json
{
  "scope": "FLR_dhaka_1_GF_a1b2",
  "meter_type": null,
  "markers": [
    {
      "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
      "meter_type": "energy_consumption",
      "value": 1247.7,
      "unit": "kWh",
      "ts": "2026-06-12T14:35:42",
      "x": 450.5,
      "y": 230.2
    },
    {
      "sensor_uid": "SEN_dhaka_1_chiller_temp_a1b2",
      "meter_type": "energy_consumption",
      "value": 856.3,
      "unit": "kWh",
      "ts": "2026-06-12T14:35:41",
      "x": 620.1,
      "y": 180.4
    }
  ]
}
```

**What it's for:** floor view — get every sensor's live value + placement coordinates (x, y) so you can show real-time dots on the floor plan.

---

## Structure: Re-Wiring (Move Nodes)

### Re-Parent a Node

```
POST /api/graph/nodes/{uid}/parent
```

**Path params:**
- `uid` (string, required) — the node to move (e.g., a floor, a system, a machine).

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "new_parent_uid": "SITE_dhaka_plant_a1b2"
}
```

**Response (200):**
```json
{
  "child_uid": "BLD_dhaka_1_a1b2",
  "parent_uid": "SITE_dhaka_plant_a1b2"
}
```

**What it's for:** move an existing node under a new parent (e.g., move a building to a different site, or a floor to a different building). The tree is cleaned up — only one parent allowed.

---

### Detach a Node (Make It a Root)

```
DELETE /api/graph/nodes/{uid}/parent
```

**Path params:**
- `uid` (string, required) — the node to detach.

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Response (200):**
```json
{
  "uid": "BLD_dhaka_1_a1b2",
  "was_child": true,
  "is_root": true
}
```

**What it's for:** cut a node's parent edge, making it a standalone root (valid in the on-demand model — no placeholder parents required).

---

## Sensor Re-Wiring (On-Demand)

### Move a Sensor's Spatial Location

```
POST /api/asset/sensors/{uid}/locate
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "location_uid": "SPA_dhaka_1_GF_lobby_a1b2"
}
```

**Response (200):**
```json
{
  "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "asset_parent_uid": "EQP_boiler_1_a1b2",
  "location_uid": "SPA_dhaka_1_GF_lobby_a1b2",
  "factory_anchors": [],
  "complete": true
}
```

**What it's for:** move a sensor deeper (e.g., from "Floor" to "Space" once the space is created). The sensor's location can change; its asset parent stays.

---

### File an Unfiled Sensor Under an Asset

```
POST /api/asset/sensors/{uid}/file
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "asset_parent_uid": "EQP_boiler_1_a1b2"
}
```

**Response (200):**
```json
{
  "sensor_uid": "SEN_dhaka_1_boiler_temp_a1b2",
  "asset_parent_uid": "EQP_boiler_1_a1b2",
  "location_uid": "FLR_dhaka_1_GF_a1b2",
  "factory_anchors": [],
  "complete": true
}
```

**What it's for:** link an unfiled sensor to equipment it monitors. Once done, the sensor appears under the asset tree.

---

### Anchor a Sensor to a Factory Line/Machine

```
POST /api/asset/sensors/{uid}/factory-anchor
```

**Path params:**
- `uid` (string, required) — the sensor's `uid`.

**Query params:** none

**Requires:** `GROUP_MANAGE`

**Request body:**
```json
{
  "factory_node_uid": "LIN_production_line_1_a1b2"
}
```

**Response (200):**
```json
{
  "sensor_uid": "SEN_line_1_energy_a1b2",
  "asset_parent_uid": null,
  "location_uid": "FLR_dhaka_1_GF_a1b2",
  "factory_anchors": ["LIN_production_line_1_a1b2"],
  "complete": false
}
```

**What it's for:** attach a sensor to a production line or machine. Lets you ask "what's the energy consumption for Line 1?" and get all sensors monitoring it.

---

## Create Factory Nodes

### Create Factory

```
POST /api/factory/factories
```

**Request body:**
```json
{
  "uid": "FAC_njf_a1b2",
  "name": "Njukumar Furnaces",
  "code": "njf"
}
```

**Response (201):** same shape as spatial nodes.

**Requires:** `GROUP_MANAGE`

**What it's for:** create the top-level factory node (like a Client for spatial).

---

### Create Unit

```
POST /api/factory/units
```

**Request body:**
```json
{
  "uid": "UNI_njf_plant1_a1b2",
  "name": "Plant 1",
  "code": "plant1",
  "parent_uid": "FAC_njf_a1b2"
}
```

**What it's for:** create a unit under a factory.

---

### Create Section

```
POST /api/factory/sections
```

**Request body:**
```json
{
  "uid": "SEC_plant1_a1b2",
  "name": "Section A",
  "code": "sec-a",
  "parent_uid": "UNI_njf_plant1_a1b2"
}
```

**What it's for:** create a section under a unit.

---

### Create SubSection

```
POST /api/factory/subsections
```

**Request body:**
```json
{
  "uid": "SSEC_plant1_welding_a1b2",
  "name": "Welding",
  "code": "welding",
  "parent_uid": "SEC_plant1_a1b2"
}
```

**What it's for:** create a subsection under a section.

---

### Create Line

```
POST /api/factory/lines
```

**Request body:**
```json
{
  "uid": "LIN_plant1_welding_line1_a1b2",
  "name": "Welding Line 1",
  "code": "line1",
  "parent_uid": "SSEC_plant1_welding_a1b2"
}
```

**What it's for:** create a production line under a subsection.

---

### Create Machine

```
POST /api/factory/machines
```

**Request body:**
```json
{
  "uid": "MAC_plant1_line1_arm1_a1b2",
  "name": "Welding Robot Arm 1",
  "code": "arm1",
  "parent_uid": "LIN_plant1_welding_line1_a1b2"
}
```

**What it's for:** create a machine under a line. A sensor can then be anchored to this machine to track its energy/resource use.

---

### Create SuperSystem

```
POST /api/asset/supersystems
```

**Request body:**
```json
{
  "uid": "SUSY_hvac_systems_a1b2",
  "name": "HVAC Systems",
  "code": "hvac"
}
```

**What it's for:** create the top-level asset node (like a Client for spatial or Factory for factory).

---

## Error Handling

**All errors follow this shape:**

```json
{
  "detail": "human-readable message"
}
```

**Common scenarios:**

| Scenario | Status | Example Response |
|----------|--------|------------------|
| Node not found | 404 | `{"detail": "sensor SEN_xyz not found"}` |
| Missing required field | 422 | `{"detail": "Field required"}` |
| Invalid enum value | 400 | `{"detail": "unknown equipment_type 'InvalidType'"}` |
| No permission | 403 | `{"detail": "sensor SEN_xyz is not in your scope"}` |
| Cycle in parent link | 400 | `{"detail": "reparenting X under Y would create a cycle"}` |

---

## NOT YET BUILT — Request These if Needed

The endpoints below **do not exist** yet. If your screen design needs one of these, ask the backend team and we'll agree on the shape.

- **Emission factors list** — needed for GHG/emissions calculation (`GET /api/emission-factors`). Not built — if your scope summary screen shows CO₂, request it.
- **Events / Alerts** — anomalies and threshold breaches (`GET /api/scopes/{uid}/events`). Detection logic exists (seed data in `meter_control_limits` table); endpoint doesn't. Request if you need event history.
- **Cost endpoints** — money per scope (`GET /api/scopes/{uid}/cost`). Needs a rate-card table. Request if you need cost tracking.
- **Derived metrics** — power factor trend, load factor, peak demand, intensity (per m² or per unit). The rollups compute `param_stats` (min/avg/max per parameter); endpoints don't expose them yet. Request if you need these.
- **Temperature / IAQ** — specific-parameter series (not all sensors are energy). The data exists in rollups as non-primary parameters; generic endpoints don't expose them yet. Request if you need air-quality or temperature metrics.
- **Status bands / thresholds** — visual good/warning/critical ranges per meter type. Request if you need colored status indicators.

---

## Example Usage (JavaScript/Axios)

```javascript
import axios from 'axios'

// Set up the client with credentials
const api = axios.create({
  baseURL: 'http://localhost:8008',
  withCredentials: true,  // CRITICAL: send cookies
  headers: { 'Content-Type': 'application/json' },
})

// Create a site
const site = await api.post('/api/spatial/sites', {
  uid: 'SITE_example_a1b2',
  name: 'Example Site',
  code: 'example',
  parent_uid: 'CMP_acme_corp_a1b2'
})
console.log(site.data)  // { uid, name, code, created_at, ... }

// Get a sensor's live value
const latest = await api.get('/api/sensors/SEN_dhaka_1_boiler_temp_a1b2/latest')
console.log(latest.data)  // { sensor_uid, cumulative, params, ts, unit, ... }

// Get a site's consumption series
const consumption = await api.get('/api/scopes/SITE_dhaka_plant_a1b2/consumption', {
  params: { grain: 'hour', from: '2026-06-01', to: '2026-06-12' }
})
console.log(consumption.data)  // { scope, grain, series: [...], total, ... }

// Upload a floor plan
const formData = new FormData()
formData.append('file', planFile)  // File from <input type="file">
const upload = await api.post(`/api/floors/FLR_dhaka_1_GF_a1b2/plan`, formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
})
console.log(upload.data)  // { floor_uid, filename, content_type, size_bytes }

// Error handling
try {
  await api.get('/api/sensors/NONEXISTENT/latest')
} catch (err) {
  if (err.response?.status === 404) {
    console.log('Sensor not found:', err.response.data.detail)
  } else if (err.response?.status === 403) {
    console.log('Access denied:', err.response.data.detail)
  }
}
```

---

## Example Usage (Fetch)

```javascript
// Set up the fetch with credentials
const api = async (method, path, body = null) => {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',  // CRITICAL: send cookies
  }
  if (body) opts.body = JSON.stringify(body)
  return fetch(`http://localhost:8008${path}`, opts).then(r => r.json())
}

// Get a sensor's live value
const latest = await api('GET', '/api/sensors/SEN_dhaka_1_boiler_temp_a1b2/latest')
console.log(latest)  // { sensor_uid, cumulative, params, ts, unit, ... }

// Upload a floor plan (fetch with FormData)
const formData = new FormData()
formData.append('file', planFile)
const upload = await fetch(
  'http://localhost:8008/api/floors/FLR_dhaka_1_GF_a1b2/plan',
  {
    method: 'POST',
    body: formData,
    credentials: 'include',
  }
).then(r => r.json())
console.log(upload)  // { floor_uid, filename, content_type, size_bytes }
```

---

## Summary

You now have every endpoint, parameter, and response shape. Build on what's here; request the "NOT YET BUILT" items if you need them. Every path, method, and JSON field is current and verified.

Questions? Ask the backend team — they own the contract.
