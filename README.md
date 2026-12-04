# College-town home sales — Part 2

An interactive dashboard answering ten questions about 35,442 completed home sales in 18 college-town cities and 11 campus areas.

## What the site shows

Q1–Q6 report fixed full-dataset analyses: city medians; city mean/median gaps; city mean-price rank changes; campus-area annual median-price changes; median days on market; and annual property-tax burden.

Q7–Q10 are interactive: select an exact bedroom count, an inclusive price range, a city and sale year, or a campus area with a maximum budget and minimum bedroom count. The charts, written answers, and result tables update together.

The dashboard also includes sticky Q1–Q10 navigation, a data-derived key-findings overview, compact currency axes, collapsible detail tables, and an individual reset for each interactive question. Q9 warns that 2026 is partial-year data while still showing every month; zero means no matching record appears in this dataset. Q10 shows a one-mile-bin distance histogram with a median marker and the matching-sale count.

## Explore

The separate Explore section filters valid-price sales by city or campus area, sale year, exact bedroom count, arbitrary inclusive price bounds, inclusive miles-to-campus bounds, and basement status. Basement values are shown as Any, Yes, No, or Unknown; missing values are never recoded as No. Its map has one city marker at the median source latitude and longitude, and selecting a marker filters Explore's metrics, charts, and results.

Explore also provides a two-location comparison, sortable city results, and shareable URL state for its controls, theme, sort order, and Q7–Q10 inputs. Light and dark themes apply to charts and map tiles as well as the page. A responsive layout keeps the document within mobile, tablet, and desktop viewport widths.

The **Data & methods** section documents price scope, city and campus definitions, days on market, missing values, the map's coordinate method, and the dataset citation.

## Insights and visualization

The Insights section contains two responses. P1 compares all recorded sale prices with the inclusive $10,000–$5,000,000 valid-price scope using source-computed means, medians, record counts, and maximum values in a chart and table. P2 describes this repository's coding-agent and independent-verification history alongside a pandas/SQL notebook workflow; it explicitly distinguishes agent-recorded actions from student experience and flags the personal preference for student confirmation.

The third design round adds distinct, tie-aware winner accents to the relevant question charts. Q3 now plots signed rank change directly: negative means an improved rank, zero means unchanged, and positive means a lower rank. Chart typography, labels, axes, units, tooltips, spacing, and mobile chart heights have also been refined, with accent colors selected for contrast on both light and dark chart surfaces.

## Live site

https://ywwang-77.github.io/Campustown-Home-Sales-Sites/

## Data notes

The site reads `data/college_town_home_sales.csv` directly and does not change or deduplicate the source data. Unless a question explicitly says otherwise, a valid sale price is from $10,000 through $5,000,000, inclusive. Q2 uses all recorded sale prices; Q3 compares all rows with valid-price rows; Q9 counts every row with a sale date without a price restriction. Explore and Q7–Q10 apply the valid-price rule.

Cities are grouped by city and state; campus areas use `university`. Medians are used except for Q2 and Q3 means. Days on market is `contract_date - list_date` and requires both dates. Q4 derives year from `sale_date`. Q6 uses only positive annual tax amounts below 10% of the corresponding valid sale price and divides summed tax by summed sale price. Missing values are excluded from calculations that need them, not treated as zero. Multiple sales at the same street address are retained as separate records.

## Verification

Run the independent data calculations and dashboard interaction checks from the repository root:

```sh
python3 scripts/verify_analysis.py
node scripts/test_dashboard.js
```

The Python script uses only the standard library to independently calculate Q1–Q10 and check multiple Q7–Q10 inputs, inclusive endpoints, empty results, Explore's Unknown feature values, arbitrary price bounds, city coordinate summaries, and the P1 before/after price-quality figures. The Node regression harness exercises the app against the original CSV with mocked browser, chart, and map APIs; it checks filter and map interactions, slider synchronization, URL restoration, comparison controls, sort indicators, theme changes, Q1–Q6 isolation, Q7–Q10 updates, P1 calculated metrics, and tie-aware chart highlighting. The P1 findings are based on 35,442 source records: 71 prices fall outside the rule (40 below $10,000, including four below $1,000, and 31 above $5,000,000); the all-row mean is $509,380.43 versus $500,972.19 after filtering, while the overall median remains $410,000.

A Playwright viewport check confirmed no document-level horizontal overflow at 390px, 768px, and 1440px, including after adding Insights. A full browser load of the CSV and CDN-hosted libraries could not be completed in this environment: `file://` blocks the dataset fetch, external CDN requests fail DNS resolution, and permission to start a local preview server was denied. The public GitHub Pages URL is listed above and set in the repository About field, but direct live-site reachability could not be confirmed here because DNS resolution failed. Consequently, live Leaflet tiles and the external chart/font assets were not browser-verified.

## Tools and deployment

The site uses plain HTML, CSS, and JavaScript with Chart.js and Leaflet loaded from their public CDNs, OpenStreetMap tiles, and the open-source DM Sans font. GitHub Pages continues to publish the repository root using `.github/workflows/pages.yml`; no build step is required.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
