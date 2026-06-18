# Master API List — for Backend Implementation

Everything the frontend needs. Base URL: `http://localhost:8008` · Auth: cookies (`withCredentials: true`).
**Status:** `EXISTS` = already in API_CONTRACT (wire it) · `BUILD` = backend must implement.

| # | Section | API Name | Method | Endpoint | Status | Used By (screen) |
|---|---|---|---|---|---|---|
| 1 | Auth | Login | POST | `/api/auth/login` | BUILD | Login |
| 2 | Auth | Logout | POST | `/api/auth/logout` | BUILD | Header |
| 3 | Auth | Current User | GET | `/api/auth/me` | BUILD | Header |
| 4 | Spatial · Read | List Root Nodes | GET | `/api/spatial/roots` | EXISTS | Sites list |
| 5 | Spatial · Read | Node Children | GET | `/api/spatial/nodes/{uid}/children` | EXISTS | Tree drill-down |
| 6 | Spatial · Read | Buildings Under Site | GET | `/api/spatial/sites/{uid}/buildings` | EXISTS | Site detail |
| 7 | Spatial · Read | Sensors Under Site | GET | `/api/spatial/sites/{uid}/sensors` | EXISTS | Site dashboard |
| 8 | Spatial · Read | Floor Sensors (placement) | GET | `/api/spatial/floors/{uid}/sensors` | EXISTS | Floor view |
| 9 | Spatial · Read | Sensors Under System | GET | `/api/asset/systems/{uid}/sensors` | EXISTS | Asset view |
| 10 | Spatial · Read | Sensors Under Section | GET | `/api/factory/sections/{uid}/sensors` | EXISTS | Factory view |
| 11 | Spatial · Read | Asset Intelligence (node details) | GET | `/api/assets/{uid}/intelligence` | EXISTS | Node details / cards |
| 12 | Spatial · Create | Create Client | POST | `/api/spatial/clients` | EXISTS | Add Site wizard |
| 13 | Spatial · Create | Create Site | POST | `/api/spatial/sites` | EXISTS | Add Site wizard |
| 14 | Spatial · Create | Create Building | POST | `/api/spatial/buildings` | EXISTS | Add Site wizard |
| 15 | Spatial · Create | Create Floor | POST | `/api/spatial/floors` | EXISTS | Add Site wizard |
| 16 | Spatial · Create | Create Space | POST | `/api/spatial/spaces` | EXISTS | Add Site wizard |
| 17 | Spatial · Create | Create SubSpace | POST | `/api/spatial/subspaces` | EXISTS | Floor designer |
| 18 | Spatial · Edit | Update Node | PUT | `/api/spatial/nodes/{uid}` | BUILD | Edit site/building/floor |
| 19 | Spatial · Edit | Delete Node | DELETE | `/api/spatial/nodes/{uid}` | BUILD | Delete site/building/floor |
| 20 | Spatial · Edit | Re-Parent Node | POST | `/api/graph/nodes/{uid}/parent` | EXISTS | Move node |
| 21 | Spatial · Edit | Detach Node | DELETE | `/api/graph/nodes/{uid}/parent` | EXISTS | Make root |
| 22 | Asset · Create | Create SuperSystem | POST | `/api/asset/supersystems` | EXISTS | Asset Library |
| 23 | Asset · Create | Create System | POST | `/api/asset/systems` | EXISTS | Asset Library |
| 24 | Asset · Create | Create SubSystem | POST | `/api/asset/subsystems` | EXISTS | Asset Library |
| 25 | Asset · Create | Create Equipment | POST | `/api/asset/equipment` | EXISTS | Asset Library |
| 26 | Asset · Create | Create Device | POST | `/api/asset/devices` | EXISTS | Asset Library |
| 27 | Asset · Create | Create Sensor | POST | `/api/asset/sensors` | EXISTS | Asset Library |
| 28 | Asset · Read | List Equipment | GET | `/api/asset/equipment?system={uid}` | BUILD | Asset Library tree |
| 29 | Asset · Read | List Sensors | GET | `/api/asset/sensors?equipment={uid}` | BUILD | Asset Library tree |
| 30 | Asset · Edit | Update Sensor | PUT | `/api/asset/sensors/{uid}` | BUILD | Asset config |
| 31 | Asset · Edit | Delete Asset | DELETE | `/api/asset/{type}/{uid}` | BUILD | Asset Library |
| 32 | Asset · Re-Wire | File Unfiled Sensor | POST | `/api/asset/sensors/{uid}/file` | EXISTS | Asset Library |
| 33 | Asset · Re-Wire | Move Sensor Location | POST | `/api/asset/sensors/{uid}/locate` | EXISTS | Asset Library |
| 34 | Asset · Re-Wire | Anchor Sensor to Factory | POST | `/api/asset/sensors/{uid}/factory-anchor` | EXISTS | Asset Library |
| 35 | Asset · Config | Save Widgets | PUT | `/api/assets/{uid}/widgets` | BUILD | Asset config (KPI/Trend/Gauge…) |
| 36 | Asset · Config | Save Thresholds | PUT | `/api/assets/{uid}/thresholds` | BUILD | Asset config (min/max) |
| 37 | Asset · Config | Save Value/Unit Config | PUT | `/api/assets/{uid}/value-config` | BUILD | Asset config (instant/cumulative) |
| 38 | Asset · Config | Publish Asset Library | POST | `/api/asset-library/publish` | BUILD | Asset Library |
| 39 | Asset · Library | Sensor Types | GET | `/api/asset-library/sensor-types` | BUILD | Asset Library dropdowns |
| 40 | Asset · Library | Equipment Types | GET | `/api/asset-library/equipment-types` | BUILD | Asset Library dropdowns |
| 41 | Asset · Library | Units | GET | `/api/asset-library/units` | BUILD | Asset Library dropdowns |
| 42 | Asset · Library | Widget Types | GET | `/api/widgets/types` | BUILD | Asset config |
| 43 | Factory · Create | Create Factory | POST | `/api/factory/factories` | EXISTS | Factory setup |
| 44 | Factory · Create | Create Unit | POST | `/api/factory/units` | EXISTS | Factory setup |
| 45 | Factory · Create | Create Section | POST | `/api/factory/sections` | EXISTS | Factory setup |
| 46 | Factory · Create | Create SubSection | POST | `/api/factory/subsections` | EXISTS | Factory setup |
| 47 | Factory · Create | Create Line | POST | `/api/factory/lines` | EXISTS | Factory setup |
| 48 | Factory · Create | Create Machine | POST | `/api/factory/machines` | EXISTS | Factory setup |
| 49 | Floor Plans | Upload Plan (DXF) | POST | `/api/floors/{floor_uid}/plan` | EXISTS | Building config / floor view |
| 50 | Floor Plans | Download Plan | GET | `/api/floors/{floor_uid}/plan` | EXISTS | Floor view |
| 51 | Floor Plans | Plan Metadata | GET | `/api/floors/{floor_uid}/plan/meta` | EXISTS | Floor view |
| 52 | Floor Plans | Delete Plan | DELETE | `/api/floors/{floor_uid}/plan` | BUILD | Building config |
| 53 | Floor Plans | Save Layout (walls/rooms) | PUT | `/api/floors/{floor_uid}/layout` | BUILD | Floor designer |
| 54 | Placement | Set Sensor Placement | PUT | `/api/sensors/{uid}/placement` | EXISTS | Floor designer |
| 55 | Placement | Remove Sensor Placement | DELETE | `/api/sensors/{uid}/placement` | BUILD | Floor designer |
| 56 | Telemetry · Sensor | Sensor Consumption Series | GET | `/api/sensors/{uid}/consumption` | EXISTS | Sensor charts |
| 57 | Telemetry · Sensor | Sensor Period Total | GET | `/api/sensors/{uid}/consumption/total` | EXISTS | KPI "vs last month" |
| 58 | Telemetry · Sensor | Sensor Latest Value | GET | `/api/sensors/{uid}/latest` | EXISTS | Live value widgets |
| 59 | Telemetry · Sensor | Sensor Parameter Series (IAQ/temp) | GET | `/api/sensors/{uid}/parameters` | BUILD | IAQ dashboard |
| 60 | Telemetry · Scope | Scope Consumption Series | GET | `/api/scopes/{node_uid}/consumption` | EXISTS | Energy charts |
| 61 | Telemetry · Scope | Scope Summary | GET | `/api/scopes/{node_uid}/summary` | EXISTS | Utility totals |
| 62 | Telemetry · Scope | Scope Live Markers | GET | `/api/scopes/{node_uid}/live` | EXISTS | Floor live dots |
| 63 | Dashboard | Building Health | GET | `/api/buildings/{uid}/health` | BUILD | Building Health card |
| 64 | Dashboard | Energy Mix (sources) | GET | `/api/scopes/{uid}/energy-mix` | BUILD | Energy Mix donut |
| 65 | Dashboard | Energy Breakdown (HVAC/Light…) | GET | `/api/scopes/{uid}/energy-breakdown` | BUILD | Breakdown widget |
| 66 | Dashboard | Recommendations / AI insights | GET | `/api/sites/{uid}/recommendations` | BUILD | "Recommended for you" |
| 67 | Dashboard | Budget / Cost | GET | `/api/scopes/{uid}/cost` | BUILD | Budget widget |
| 68 | Dashboard | Emission Factors (CO₂) | GET | `/api/emission-factors` | BUILD | Emissions widget |
| 69 | Dashboard | Utility Health Index | GET | `/api/scopes/{uid}/utility-health` | BUILD | Health gauge |
| 70 | Dashboard | Status Bands (good/warn/crit) | GET | `/api/meter-types/status-bands` | BUILD | Status colours |
| 71 | IAQ | IAQ Snapshot (CO₂/TVOC/PM) | GET | `/api/scopes/{uid}/iaq` | BUILD | IAQ dashboard |
| 72 | IAQ | IAQ Trend | GET | `/api/scopes/{uid}/iaq/trend` | BUILD | IAQ dashboard |
| 73 | Heatmap | Floor Heatmap | GET | `/api/floors/{uid}/heatmap` | BUILD | Heatmap overlay |
| 74 | Alerts | List Events / Alerts | GET | `/api/scopes/{uid}/events` | BUILD | Alerts page |
| 75 | Alerts | Alerts Summary (counts) | GET | `/api/scopes/{uid}/events/summary` | BUILD | Alert badges |
| 76 | Alerts | Alerts Timeline | GET | `/api/scopes/{uid}/events/timeline` | BUILD | Alarm timeline |
| 77 | Alerts | Acknowledge Alert | PUT | `/api/events/{uid}/ack` | BUILD | Alerts page |
| 78 | Notifications | List Notifications | GET | `/api/notifications` | BUILD | Bell icon |
| 79 | Notifications | Mark Read | PUT | `/api/notifications/{uid}/read` | BUILD | Bell icon |
| 80 | AI Assistant | Chat | POST | `/api/ai/chat` | BUILD | Setup assistant |
| 81 | AI Assistant | Auto-Detect Buildings (CAD) | POST | `/api/ai/auto-detect` | BUILD | Setup assistant |
| 82 | Reports | List Reports | GET | `/api/reports` | BUILD | Reports page |
| 83 | Reports | Generate Report | POST | `/api/reports` | BUILD | Reports page |
| 84 | Reports | Export Report | GET | `/api/reports/{uid}/export` | BUILD | Reports page |
| 85 | Search | Global Search | GET | `/api/search?q=` | BUILD | Header search |

## Totals
- **Total: 85 endpoints**
- **EXISTS (wire only): 35**
- **BUILD (backend to implement): 50**

## Priority for backend (build order)
1. **Auth** (1–3)
2. **Spatial edit + asset reads** (18–19, 28–29)
3. **Alerts / events** (74–77) — unblocks Alerts page + status badges
4. **Dashboard widgets** (63–70) — Energy Mix, Building Health, Cost, Emissions
5. **Asset config persistence** (35–42)
6. **IAQ + heatmap** (59, 71–73)
7. **Search, reports, notifications, AI** (78–85)

## Not backend (frontend handles)
- 3D buildings → Overpass/OSM · Location search → Nominatim / Google Places
