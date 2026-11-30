"""Refresh the bundled CC0 directory from a local DataMeet stations.json GeoJSON snapshot."""
import json
import math
import re
import sys
from pathlib import Path

catalog = Path(__file__).resolve().parents[1] / "src/data/stations.json"
current = json.loads(catalog.read_text())
curated = {s["code"] for s in current["stations"]}

def demo_distance(geometry):
    if not geometry or geometry.get("type") != "Point":
        return 0
    lon, lat = geometry["coordinates"]
    if not (65 <= lon <= 100 and 5 <= lat <= 39):
        return 0
    origin_lon, origin_lat = 80.2755, 13.0825
    a = math.sin(math.radians(lat - origin_lat) / 2) ** 2
    a += math.cos(math.radians(origin_lat)) * math.cos(math.radians(lat)) * math.sin(math.radians(lon - origin_lon) / 2) ** 2
    return round(12742 * math.asin(math.sqrt(a)))

directory = {}
for feature in json.loads(Path(sys.argv[1]).read_text())["features"]:
    props = feature["properties"]
    code, name = props["code"].strip().upper(), (props.get("name") or "").strip()
    if code in curated or not re.fullmatch(r"[A-Z0-9]{1,5}", code) or not name:
        continue
    directory[code] = dict(code=code, name=name, state=props.get("state") or "", km=demo_distance(feature.get("geometry")), aliases=[])

original = catalog.read_text().split(',\n  "directory": [')[0].rstrip().removesuffix("}").rstrip()
rows = [json.dumps(directory[code], ensure_ascii=False, separators=(",", ":")) for code in sorted(directory)]
catalog.write_text(original + ',\n  "directory": [\n    ' + ',\n    '.join(rows) + '\n  ]\n}\n')
print(f"{len(curated)} curated + {len(rows)} imported stations")
