#!/usr/bin/env python3
"""Independently verify the website's ten analyses against the source CSV."""

import csv
from collections import Counter, defaultdict
from datetime import date
from decimal import Decimal
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CSV_PATH = ROOT / "data" / "college_town_home_sales.csv"
LOW_PRICE = Decimal("10000")
HIGH_PRICE = Decimal("5000000")
ZERO = Decimal("0")
TEN_PERCENT = Decimal("0.10")
MONTHS = (
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
)


def decimal_value(value):
    return Decimal(value) if value not in (None, "") else None


def median(values):
    values = sorted(values)
    if not values:
        return None
    middle = len(values) // 2
    if len(values) % 2:
        return values[middle]
    return (values[middle - 1] + values[middle]) / 2


def city(row):
    return f"{row['city']}, {row['state']}"


def valid_price(row):
    price = row["sale_price"]
    return price is not None and LOW_PRICE <= price <= HIGH_PRICE


def dom(row):
    if not row["list_date"] or not row["contract_date"]:
        return None
    return (date.fromisoformat(row["contract_date"]) - date.fromisoformat(row["list_date"])).days


def rank_means(rows):
    groups = defaultdict(list)
    for row in rows:
        groups[city(row)].append(row["sale_price"])
    averages = {name: sum(values) / len(values) for name, values in groups.items() if values}
    ordered = sorted(averages.items(), key=lambda item: (-item[1], item[0]))
    ranks = {}
    previous = None
    rank = 0
    for index, (name, value) in enumerate(ordered, start=1):
        if index == 1 or value != previous:
            rank = index
        ranks[name] = rank
        previous = value
    return averages, ranks


def load_rows():
    with CSV_PATH.open(newline="", encoding="utf-8-sig") as source:
        records = list(csv.DictReader(source))
    for row in records:
        row["sale_price"] = decimal_value(row["sale_price"])
        row["tax_annual_amount"] = decimal_value(row["tax_annual_amount"])
        row["miles_to_campus"] = decimal_value(row["miles_to_campus"])
        row["latitude"] = decimal_value(row["latitude"])
        row["longitude"] = decimal_value(row["longitude"])
        row["beds"] = int(row["beds"]) if row["beds"] else None
        row["has_basement"] = {"1": "yes", "0": "no"}.get(row["has_basement"] or "")
    return records


def q7(rows, bedrooms):
    groups = defaultdict(list)
    for row in rows:
        if valid_price(row) and row["beds"] == bedrooms:
            groups[city(row)].append(row["sale_price"])
    return {name: (median(values), len(values)) for name, values in groups.items()}


def q8(rows, minimum, maximum):
    if minimum < ZERO or maximum < ZERO or minimum > maximum:
        return None
    groups = defaultdict(list)
    for row in rows:
        price = row["sale_price"]
        days = dom(row)
        if valid_price(row) and minimum <= price <= maximum and days is not None:
            groups[city(row)].append(days)
    return {name: (median(values), len(values)) for name, values in groups.items()}


def q9(rows, selected_city, selected_year):
    counts = Counter()
    for row in rows:
        if city(row) != selected_city or not row["sale_date"]:
            continue
        closed = date.fromisoformat(row["sale_date"])
        if closed.year == selected_year:
            counts[closed.month] += 1
    return [counts[month] for month in range(1, 13)]


def q10(rows, selected_campus, maximum_budget, minimum_bedrooms):
    matches = [
        row for row in rows
        if row["university"] == selected_campus
        and valid_price(row)
        and row["sale_price"] <= maximum_budget
        and row["beds"] is not None
        and row["beds"] >= minimum_bedrooms
    ]
    distances = [row["miles_to_campus"] for row in matches if row["miles_to_campus"] is not None]
    return len(matches), len(distances), median(distances)


def explore_filtered_rows(
    rows,
    location="all",
    year="all",
    bedrooms="all",
    minimum_price=LOW_PRICE,
    maximum_price=HIGH_PRICE,
    minimum_distance=None,
    maximum_distance=None,
    basement="any",
):
    matches = []
    for row in rows:
        if not valid_price(row) or not minimum_price <= row["sale_price"] <= maximum_price:
            continue
        if location.startswith("campus:") and row["university"] != location[7:]:
            continue
        if location.startswith("city:") and city(row) != location[5:]:
            continue
        if year != "all" and (not row["sale_date"] or date.fromisoformat(row["sale_date"]).year != year):
            continue
        if bedrooms != "all" and row["beds"] != bedrooms:
            continue
        distance = row["miles_to_campus"]
        if distance is None or (minimum_distance is not None and distance < minimum_distance):
            continue
        if maximum_distance is not None and distance > maximum_distance:
            continue
        feature_value = row["has_basement"] if row["has_basement"] is not None else "unknown"
        if basement != "any" and feature_value != basement:
            continue
        matches.append(row)
    return matches


def show_price(value):
    return f"${value:,.2f}" if value is not None else "n/a"


def main():
    rows = load_rows()
    valid_rows = [row for row in rows if valid_price(row)]
    cities = sorted({city(row) for row in rows})
    campuses = sorted({row["university"] for row in rows})
    all_prices = [row["sale_price"] for row in rows]
    valid_prices = [row["sale_price"] for row in valid_rows]
    excluded_prices = [price for price in all_prices if price < LOW_PRICE or price > HIGH_PRICE]
    all_price_mean = sum(all_prices) / len(all_prices)
    valid_price_mean = sum(valid_prices) / len(valid_prices)
    all_price_median = median(all_prices)
    valid_price_median = median(valid_prices)
    under_limit = sum(price < LOW_PRICE for price in all_prices)
    under_thousand = sum(price < Decimal("1000") for price in all_prices)
    over_limit = sum(price > HIGH_PRICE for price in all_prices)
    excluded_price_total = sum(excluded_prices, ZERO)
    mean_reduction = all_price_mean - valid_price_mean
    mean_reduction_percent = mean_reduction / all_price_mean * 100
    assert len(rows) == 35442 and len(valid_rows) == 35371
    assert len(excluded_prices) == 71
    assert under_limit == 40 and under_thousand == 4 and over_limit == 31
    assert sum(price == ZERO for price in all_prices) == 1
    assert max(all_prices) == Decimal("81510000")
    assert all_price_median == valid_price_median == Decimal("410000")
    assert excluded_price_total == Decimal("333574039")

    q1_groups = defaultdict(list)
    for row in valid_rows:
        q1_groups[city(row)].append(row["sale_price"])
    q1 = {name: median(values) for name, values in q1_groups.items()}
    q1_max = max(q1.values())
    q1_winners = sorted(name for name, value in q1.items() if value == q1_max)

    q2_groups = defaultdict(list)
    for row in rows:
        q2_groups[city(row)].append(row["sale_price"])
    q2 = {
        name: (sum(prices) / len(prices), median(prices))
        for name, prices in q2_groups.items()
    }
    q2_gaps = {name: (average - middle) / middle for name, (average, middle) in q2.items() if middle}
    q2_max = max(q2_gaps.values())
    q2_winners = sorted(name for name, value in q2_gaps.items() if value == q2_max)

    all_means, all_ranks = rank_means(rows)
    valid_means, valid_ranks = rank_means(valid_rows)
    rank_changes = {
        name: valid_ranks[name] - all_ranks[name]
        for name in all_ranks.keys() & valid_ranks.keys()
        if valid_ranks[name] != all_ranks[name]
    }
    assert rank_changes == {
        "Athens, GA": 2,
        "Madison, WI": -1,
        "State College, PA": -1,
    }

    q4_values = {}
    for campus in campuses:
        year_medians = {}
        year_counts = {}
        for year in (2024, 2025):
            prices = [
                row["sale_price"] for row in valid_rows
                if row["university"] == campus and row["sale_date"]
                and date.fromisoformat(row["sale_date"]).year == year
            ]
            year_medians[year] = median(prices)
            year_counts[year] = len(prices)
        change = (
            (year_medians[2025] - year_medians[2024]) / year_medians[2024] * 100
            if year_medians[2024] is not None and year_medians[2025] is not None
            else None
        )
        q4_values[campus] = (year_medians[2024], year_medians[2025], change, year_counts)
    decreasing_areas = sorted(
        campus for campus, (_, _, change, _) in q4_values.items()
        if change is not None and change < 0
    )

    q5_values = {}
    for campus in campuses:
        days = [dom(row) for row in valid_rows if row["university"] == campus and dom(row) is not None]
        q5_values[campus] = (median(days), len(days))
    fastest = min(value for value, count in q5_values.values() if count)
    slowest = max(value for value, count in q5_values.values() if count)
    fastest_areas = sorted(campus for campus, (value, count) in q5_values.items() if count and value == fastest)
    slowest_areas = sorted(campus for campus, (value, count) in q5_values.items() if count and value == slowest)

    q6_values = {}
    for campus in campuses:
        eligible = [
            row for row in valid_rows
            if row["university"] == campus
            and row["tax_annual_amount"] is not None
            and ZERO < row["tax_annual_amount"] < row["sale_price"] * TEN_PERCENT
        ]
        tax_total = sum((row["tax_annual_amount"] for row in eligible), ZERO)
        sale_total = sum((row["sale_price"] for row in eligible), ZERO)
        q6_values[campus] = (tax_total / sale_total * 100 if sale_total else None, len(eligible))

    print(f"Loaded {len(rows):,} rows, {len(valid_rows):,} valid-price rows, {len(cities)} cities, and {len(campuses)} campus areas.")
    print(f"Q1: {', '.join(q1_winners)} at {show_price(q1_max)}.")
    print(
        f"Price quality: {len(excluded_prices)} excluded ({under_limit} below $10,000; "
        f"{under_thousand} below $1,000; {over_limit} above $5,000,000). "
        f"Mean {show_price(all_price_mean)} → {show_price(valid_price_mean)} "
        f"(-{show_price(mean_reduction)}, {mean_reduction_percent:.2f}%); "
        f"median {show_price(all_price_median)} → {show_price(valid_price_median)}; "
        f"excluded net total {show_price(excluded_price_total)}."
    )
    q2_example = q2[q2_winners[0]]
    print(
        f"Q2: {', '.join(q2_winners)}; mean {show_price(q2_example[0])}, "
        f"median {show_price(q2_example[1])}, gap {q2_max * 100:.2f}%."
    )
    print(f"Q3: {len(rank_changes)} cities change rank: {dict(sorted(rank_changes.items()))}.")
    q4_increases = [
        (campus, values[2])
        for campus, values in q4_values.items()
        if values[2] is not None and values[2] > 0
    ]
    largest_increase = max((value for _, value in q4_increases), default=None)
    increase_areas = sorted(campus for campus, value in q4_increases if value == largest_increase)
    print(
        f"Q4: largest increase {largest_increase:.2f}% "
        f"({', '.join(increase_areas)}); decreases in {', '.join(decreasing_areas) if decreasing_areas else 'none'}."
    )
    print(f"Q5: fastest {fastest} days ({', '.join(fastest_areas)}); slowest {slowest} days ({', '.join(slowest_areas)}).")
    tax_burdens = [value for value, count in q6_values.values() if count]
    highest_burden = max(tax_burdens)
    lowest_burden = min(tax_burdens)
    highest_areas = sorted(campus for campus, (value, count) in q6_values.items() if count and value == highest_burden)
    lowest_areas = sorted(campus for campus, (value, count) in q6_values.items() if count and value == lowest_burden)
    print(f"Q6: highest {highest_burden:.4f}% ({', '.join(highest_areas)}); lowest {lowest_burden:.4f}% ({', '.join(lowest_areas)}).")

    exact_bedroom_cases = [2, 3, 4, 99]
    for bedroom_count in exact_bedroom_cases:
        result = q7(rows, bedroom_count)
        assert all(count > 0 for _, count in result.values())
        if result:
            lowest = min(value for value, _ in result.values())
            winners = sorted(name for name, (value, _) in result.items() if value == lowest)
            print(f"Q7 ({bedroom_count} bedrooms): {len(result)} cities; lowest {', '.join(winners)} at {show_price(lowest)}.")
        else:
            assert bedroom_count == 99
            print(f"Q7 ({bedroom_count} bedrooms): no matching sales (empty-result handling).")

    date_row = next(row for row in rows if valid_price(row) and row["sale_price"] is not None and dom(row) is not None)
    price = date_row["sale_price"]
    q8_cases = [(LOW_PRICE, HIGH_PRICE), (Decimal("123456"), Decimal("234567")), (price, price), (Decimal("300000"), Decimal("200000"))]
    for minimum, maximum in q8_cases:
        result = q8(rows, minimum, maximum)
        if result is None:
            assert minimum > maximum
            print(f"Q8 ({show_price(minimum)}–{show_price(maximum)}): invalid inverted range rejected.")
        elif result:
            shortest = min(value for value, _ in result.values())
            winners = sorted(name for name, (value, _) in result.items() if value == shortest)
            print(f"Q8 ({show_price(minimum)}–{show_price(maximum)}): {len(result)} cities; shortest {', '.join(winners)} at {shortest} days.")
        else:
            print(f"Q8 ({show_price(minimum)}–{show_price(maximum)}): no matching sales.")
    assert q8(rows, price, price) is not None
    assert date_row["city"] + ", " + date_row["state"] in q8(rows, price, price)

    dated_cities = Counter(city(row) for row in rows if row["sale_date"])
    selected_cities = [name for name, _ in dated_cities.most_common(2)]
    years = sorted({date.fromisoformat(row["sale_date"]).year for row in rows if row["sale_date"]})
    for selected_city, selected_year in [(selected_cities[0], years[-1]), (selected_cities[-1], years[0])]:
        monthly = q9(rows, selected_city, selected_year)
        assert len(monthly) == 12 and sum(monthly) > 0
        highest = max(monthly)
        winners = [month for month, count in enumerate(monthly, start=1) if count == highest]
        print(f"Q9 ({selected_city}, {selected_year}): {sum(monthly)} sales; busiest month(s) {', '.join(MONTHS[month - 1] for month in winners)} at {highest}.")

    campus_row = next(row for row in valid_rows if row["miles_to_campus"] is not None)
    endpoint = q10(rows, campus_row["university"], campus_row["sale_price"], campus_row["beds"])
    assert endpoint[0] >= 1 and endpoint[1] >= 1
    print(f"Q10 (exact budget/bedroom endpoint, {campus_row['university']}): {endpoint[0]} sales; median distance {endpoint[2]} miles.")
    other_campus = next(campus for campus in campuses if campus != campus_row["university"])
    other = q10(rows, other_campus, Decimal("500000"), 4)
    empty = q10(rows, campus_row["university"], ZERO, 0)
    no_bedrooms = q10(rows, campus_row["university"], HIGH_PRICE, 99)
    assert empty[0] == 0 and no_bedrooms[0] == 0
    print(f"Q10 ({other_campus}, $500,000, 4+ bedrooms): {other[0]} sales; median distance {other[2]} miles.")
    print(f"Q10 (zero budget / 99+ bedrooms): {empty[0]} / {no_bedrooms[0]} sales (empty-result cases).")

    distances = [row["miles_to_campus"] for row in rows if row["miles_to_campus"] is not None]
    explore_all = explore_filtered_rows(
        rows,
        minimum_distance=min(distances),
        maximum_distance=max(distances),
    )
    assert len(explore_all) == len(valid_rows)
    arbitrary_explore = explore_filtered_rows(
        rows,
        minimum_price=Decimal("123456"),
        maximum_price=Decimal("234567"),
        minimum_distance=min(distances),
        maximum_distance=max(distances),
    )
    assert arbitrary_explore and all(Decimal("123456") <= row["sale_price"] <= Decimal("234567") for row in arbitrary_explore)
    unknown_basement = explore_filtered_rows(
        rows,
        minimum_distance=min(distances),
        maximum_distance=max(distances),
        basement="unknown",
    )
    yes_basement = explore_filtered_rows(rows, minimum_distance=min(distances), maximum_distance=max(distances), basement="yes")
    no_basement = explore_filtered_rows(rows, minimum_distance=min(distances), maximum_distance=max(distances), basement="no")
    assert unknown_basement and yes_basement and no_basement
    assert len(unknown_basement) == sum(row["has_basement"] is None for row in valid_rows)

    boundary_row = next(row for row in unknown_basement if row["miles_to_campus"] is not None and row["sale_date"])
    boundary_result = explore_filtered_rows(
        rows,
        location=f"city:{city(boundary_row)}",
        year=date.fromisoformat(boundary_row["sale_date"]).year,
        bedrooms=boundary_row["beds"],
        minimum_price=boundary_row["sale_price"],
        maximum_price=boundary_row["sale_price"],
        minimum_distance=boundary_row["miles_to_campus"],
        maximum_distance=boundary_row["miles_to_campus"],
        basement="unknown",
    )
    assert boundary_row["listing_id"] in {row["listing_id"] for row in boundary_result}
    empty_explore = explore_filtered_rows(rows, minimum_price=ZERO, maximum_price=ZERO)
    assert not empty_explore
    campus_selection = explore_filtered_rows(
        rows,
        location=f"campus:{campus_row['university']}",
        minimum_distance=min(distances),
        maximum_distance=max(distances),
    )
    assert campus_selection and all(row["university"] == campus_row["university"] for row in campus_selection)
    city_coordinates = defaultdict(list)
    for row in rows:
        assert row["latitude"] is not None and row["longitude"] is not None
        city_coordinates[city(row)].append((row["latitude"], row["longitude"]))
    coordinate_medians = {
        name: (median([point[0] for point in points]), median([point[1] for point in points]))
        for name, points in city_coordinates.items()
    }
    assert len(coordinate_medians) == len(cities) and all(latitude is not None and longitude is not None for latitude, longitude in coordinate_medians.values())
    print(
        f"Explore: {len(explore_all):,} default valid-price sales; "
        f"{len(unknown_basement):,} Unknown, {len(yes_basement):,} Yes, and {len(no_basement):,} No basement records."
    )
    print(f"Explore: arbitrary $123,456–$234,567 price interval matched {len(arbitrary_explore):,} sales; {len(coordinate_medians)} city coordinate medians are available.")
    print("Explore filters include exact price/distance endpoints, city/campus selection, bedroom/year filters, and an empty-result case.")

    assert len(q1) == len(cities) and len(q2) == len(cities)
    assert set(q4_values) == set(campuses) and set(q5_values) == set(campuses) and set(q6_values) == set(campuses)
    assert len(q2_gaps) == len(cities)
    print("Independent Python checks passed, including multiple interactive inputs, inclusive endpoint checks, and empty-result cases.")


if __name__ == "__main__":
    main()
