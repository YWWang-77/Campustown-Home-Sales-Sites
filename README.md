# College-town home sales — Part 2

An interactive dashboard answering ten questions about 35,442 completed home sales in 18 college-town cities and 11 campus areas.

## What the site shows

Q1–Q6 report fixed full-dataset analyses: city medians; city mean/median gaps; city mean-price rank changes; campus-area annual median-price changes; median days on market; and annual property-tax burden.

Q7–Q10 are interactive: select an exact bedroom count, an inclusive price range, a city and sale year, or a campus area with a maximum budget and minimum bedroom count. The charts, written answers, and result tables update together.

The dashboard also includes sticky Q1–Q10 navigation, a data-derived key-findings overview, compact currency axes, collapsible detail tables, and an individual reset for each interactive question. Q9 warns that 2026 is partial-year data while still showing every month; zero means no matching record appears in this dataset. Q10 shows a one-mile-bin distance histogram with a median marker and the matching-sale count.

## Live site

https://ywwang-77.github.io/Campustown-Home-Sales-Sites/

## Data notes

The site reads `data/college_town_home_sales.csv` directly and does not change or deduplicate the source data. Unless a question explicitly says otherwise, a valid sale price is from $10,000 through $5,000,000, inclusive. Q2 uses all recorded sale prices; Q3 compares all rows with valid-price rows; Q9 counts every row with a sale date without a price restriction.

Cities are grouped by city and state; campus areas use `university`. Medians are used except for Q2 and Q3 means. Days on market is `contract_date - list_date` and requires both dates. Q4 derives year from `sale_date`. Q6 uses only positive annual tax amounts below 10% of the corresponding valid sale price and divides summed tax by summed sale price. Missing values are excluded from calculations that need them, not treated as zero. Multiple sales at the same street address are retained as separate records.

## Verification

Run the independent Python checks from the repository root with:

```sh
python3 scripts/verify_analysis.py
```

The script uses Python's standard library and prints calculated summary results plus multi-input checks for Q7–Q10, including empty results and inclusive endpoints. The dashboard regression also checks that Q1–Q6 remain unchanged after filters, all four reset buttons restore defaults, Q9 retains 12 months and only warns in 2026, Q10 histogram counts match qualifying sales, and Q4–Q6 bars are value-sorted.

## Tools and deployment

The site uses plain HTML, CSS, and JavaScript with Chart.js loaded from jsDelivr. GitHub Pages continues to publish the repository root using `.github/workflows/pages.yml`; no build step is required.

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
