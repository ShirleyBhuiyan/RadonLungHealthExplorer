"""Rebuilds the dashboard's offline data from the local source extracts."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"


def read_counties(filename):
    # Keeps FIPS codes as strings to preserve leading zeros.
    counties = {}
    with (DATA / filename).open(encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        if not reader.fieldnames or len(set(reader.fieldnames)) != len(reader.fieldnames):
            raise ValueError(f"Empty file or duplicate columns in {filename}")
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"Wrong column count in {filename} on line {reader.line_num}")
            code = row["fips"].strip()
            if code:
                code = code.zfill(5)
            if not code.isascii() or not code.isdigit() or len(code) != 5 or code == "00000" or code in counties:
                raise ValueError(f"Missing, invalid or duplicate county in {filename}: {code}")
            row["fips"] = code
            counties[code] = row
    return counties


def connecticut_counties(places):
    # Maps nine CDC planning regions to eight older Connecticut counties.
    # Counts each town once and weights regional percentages by town population.
    totals = {}
    seen = set()
    fields = ["asthma_pct", "copd_pct", "smoking_pct"]
    with (DATA / "ct-towns.csv").open(encoding="utf-8", newline="") as source:
        for town in csv.DictReader(source):
            town_id = town["town_geoid"]
            if len(town_id) != 10 or not town_id.startswith("09") or not town_id.isdigit():
                raise ValueError(f"Invalid Connecticut town: {town_id}")
            if town_id in seen:
                raise ValueError(f"Duplicate Connecticut town: {town_id}")
            seen.add(town_id)
            region = places[town_id[:5]]
            code = town["county_fips"]
            population = int(town["population_2023"])
            if not code.startswith("09") or population <= 0 or region["places_release"] != "2025":
                raise ValueError(f"Check the population, county or PLACES release for {town_id}")
            if code not in totals:
                totals[code] = {"population": 0, "places_release": "2025"}
                for field in fields:
                    totals[code][field] = 0
            totals[code]["population"] += population
            for field in fields:
                totals[code][field] += population * float(region[field])

    if len(seen) != 169 or len(totals) != 8:
        raise ValueError("Check the Connecticut town crosswalk.")
    for row in totals.values():
        for field in fields:
            row[field] = f"{row[field] / row['population']:.1f}"
        row["population"] = str(row["population"])
    return totals


def prepare():
    health = read_counties("us-county-radon-zones.csv")
    context = read_counties("county-context.csv")
    if health.keys() != context.keys():
        raise ValueError("Each county must have a context row, even when estimates are blank.")

    radon = read_counties("radon-crosswalk.csv")
    cancer = read_counties("nci-rates.csv")
    places = read_counties("places.csv")
    ct = connecticut_counties(places)
    if set(ct) != {code for code in health if code.startswith("09")}:
        raise ValueError("Connecticut towns must cover the eight original counties.")
    places.update(ct)
    if health.keys() != radon.keys():
        raise ValueError("Every county needs a radon source entry.")

    # Joins counties by FIPS code and leaves missing cancer rates blank.
    for code, row in health.items():
        row.update(context[code])
        zone = radon[code]
        if zone["epa_zone"] != row["epa_radon_zone"]:
            raise ValueError(f"Radon zone mismatch for {code}")
        if zone["match"] not in ("name", "renamed", "historical area"):
            raise ValueError(f"Unknown radon match for {code}")
        row["radon_match"] = zone["match"]

        # Uses the same release for prevalence estimates and population weights.
        source = places[code]
        for field in ["asthma_pct", "copd_pct", "smoking_pct", "population", "places_release"]:
            row[field] = source[field]
        if source["places_release"] == "2025":
            row["places_year"] = "2023"
        elif source["places_release"] == "2024":
            row["places_year"] = "2022"
        else:
            raise ValueError(f"Unknown CDC release for {code}")

        # Replaces the original lower confidence limits with NCI incidence rates.
        # Reads mortality rates from the same NCI extract.
        # Matches Bedford County to the combined NCI code after the 2013 consolidation.
        nci_code = "51917" if code == "51019" else code
        if code in ("02063", "02066"):
            # Leaves rates blank because NCI combines these two areas.
            rates = {"incidence": "", "mortality": "", "annual_deaths": "", "trend": ""}
        else:
            rates = cancer[nci_code]
        for key in ["incidence", "mortality"]:
            if not rates[key]:
                if rates.get(key + "_lower") or rates.get(key + "_upper"):
                    raise ValueError(f"Missing {key} with reported limits for {code}")
            else:
                low = float(rates[key + "_lower"])
                high = float(rates[key + "_upper"])
                if not 0 <= low <= float(rates[key]) <= high:
                    raise ValueError(f"Check {key} and its limits for {code}")
        if rates["annual_deaths"] and int(rates["annual_deaths"]) < 0:
            raise ValueError(f"Invalid annual death count for {code}")
        if rates["trend"] not in ("", "*", "rising", "stable", "falling"):
            raise ValueError(f"Invalid mortality trend for {code}")
        row["lung_cancer_incidence_rate"] = rates["incidence"]
        row["lung_cancer_death_rate"] = rates["mortality"]
        row["lung_cancer_death_count"] = rates["annual_deaths"]
        row["lung_cancer_trend"] = rates["trend"]
        if int(row["population"]) <= 0:
            raise ValueError(f"Invalid population for {code}")
        if row["epa_radon_zone"] not in ("1", "2", "3"):
            raise ValueError(f"Unexpected radon zone for {code}")
        if int(row["rucc_2023"]) not in range(1, 10):
            raise ValueError(f"Unexpected rural-urban code for {code}")
        for key in ["smoking_pct", "asthma_pct", "copd_pct", "poverty_pct"]:
            if row[key] and not 0 <= float(row[key]) <= 100:
                raise ValueError(f"Invalid percentage for {code}: {key}")
        if row["median_income"] and int(row["median_income"]) <= 0:
            raise ValueError(f"Invalid median household income for {code}")

    rows = list(health.values())
    with (DATA / "us-county-radon-zones-prepared.csv").open("w", newline="", encoding="utf-8") as output:
        writer = csv.DictWriter(output, fieldnames=rows[0].keys())
        writer.writeheader()
        writer.writerows(rows)

    # Bundles the data in a script so the dashboard works offline.
    boundaries = json.loads((DATA / "states-10m.json").read_text(encoding="utf-8"))
    bundle = {"counties": rows, "map": boundaries}
    script = "// Generated by prepare_data.py from the local data folder.\n"
    script += "window.explorerData = " + json.dumps(bundle, separators=(",", ":")) + ";\n"
    (DATA / "dashboard-data.js").write_text(script, encoding="utf-8")
    print("County records:", len(rows))
    for key in ["rucc_2023", "median_income", "poverty_pct", "lung_cancer_incidence_rate", "lung_cancer_death_rate"]:
        print(key, sum(bool(row[key]) for row in rows), "reported")
    return rows


if __name__ == "__main__":
    prepare()
