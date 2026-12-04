# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```

## 2026-12-03: Building the Part 2 dashboard

- **Asked:**

```text
Continue developing my existing website for Part 2 of the College-Town Home Sales Website Project.

First, read AGENTS.md, docs/data_description_sheet.md, the existing website code, and the dataset. Follow all repository instructions.

Build a working website with ten clearly labeled sections, Q1 through Q10.

Data rules:
- Valid sale prices range from $10,000 to $5,000,000, inclusive, unless otherwise specified.
- Campus area means the university column.
- City means city and state together.
- Days on market equals contract_date minus list_date in days. Only use records with both dates.
- Year and month come from sale_date.
- Use the median unless the question asks for the mean.
- Do not remove records with duplicate street addresses. listing_id is the key.
- Report all ties.
- Preserve the original dataset.

Required questions:

Q1. Which city has the highest median sale price? Show every city's median sale price.

Q2. Using all rows without the price restriction, which city's mean sale price is furthest above its median as a percentage of the median? Calculate (mean - median) / median. Show every city's mean and median, and explain the largest gap in one or two sentences.

Q3. Rank cities by mean sale price twice: using all rows and using only valid sale prices. Show which cities change rank and by how many positions. Rank 1 is the highest mean.

Q4. For each campus area, calculate the percentage change in median sale price from 2024 to 2025. Identify the largest increase and all campus areas with decreases.

Q5. Calculate median days on market for every campus area. Identify the fastest and slowest campus areas.

Q6. For every campus area, calculate total annual property tax as a percentage of total sale price. Use only rows with valid sale prices and tax_annual_amount greater than zero and less than 10% of the corresponding sale price. Divide the sum of taxes by the sum of sale prices. Identify the highest and lowest tax burdens.

Q7. For a selected exact number of bedrooms, identify the city with the lowest median sale price. Show every city's median sale price and sales count.

Q8. For a selected price range, identify the city with the shortest median days on market. Show every city's median days on market and the number of sales used.

Q9. For a selected city and year, show monthly sales counts from January through December. Identify the month or months with the most sales. Use all rows with a sale date, without the price restriction.

Q10. For a selected campus area, maximum budget, and minimum number of bedrooms, calculate the median miles_to_campus and the number of sales meeting the conditions.

Implementation requirements:
- Every question must include a written answer with exact numbers and a chart.
- Use at least three different chart types across the ten questions.
- Q1–Q6 must always show full-dataset results and must not respond to interactive filters.
- Q7–Q10 must dynamically update both charts and written answers when inputs change.
- Q8 and Q10 must accept arbitrary numeric price inputs rather than only preset ranges.
- All ranges and limits include their endpoints.
- Q7, Q8, and Q10 must still respect the valid sale price rule.
- Handle missing values appropriately. Do not treat missing values as zero.
- Display friendly messages when no records match.
- Include clear chart titles, labels, units, and tooltips.
- Preserve the existing GitHub Pages deployment configuration.

Independently verify the calculations using Python or SQL. Test Q7–Q10 with multiple input combinations and summarize the verification results.

For this first round, prioritize correct calculations and functional charts. Use a clean, simple layout. More advanced interactive features and visual design improvements will be implemented in later rounds.

Document your changes in AGENT_LOG.md and create a pull request for my review. Do not merge the pull request yourself.
```

- **Agent produced:** Replaced the single-question page with a ten-section responsive dashboard, static Q1–Q6 calculations, dynamic Q7–Q10 controls, chart/table output, an independent Python verification script, and updated project documentation. Kept the existing root-publishing Pages workflow and source datasets unchanged.
- **Checked or changed:** Python independently processed all 35,442 rows (35,371 valid-price rows). It confirmed the Q1 leader (Davis, CA, $889,000), Q2 leader (Athens, GA, 32.80% above its median), 3 Q3 rank changes, 2 Q4 decreases, Q5's 7/27-day extremes, and all Q6 campus burdens. Q7 was checked at 2, 3, 4, and 99 bedrooms; Q8 at the full valid range, an arbitrary range, an exact observed-price endpoint, and an inverted range; Q9 with Gainesville/2026 and Madison/2023; and Q10 with two campuses/budgets plus empty-result cases. A Node DOM/Chart.js harness also exercised those controls and their tables. The first Q2 implementation named only the first city at the maximum gap; reviewing the all-ties requirement caught it, and the answer now names every tied city. A local browser preview was not run because the server-start request was denied. The GitHub Pages workflow was not changed.

## 2026-12-03: Improving Part 2 dashboard usability

- **Asked:**

```text
Continue improving the existing Part 2 dashboard on the main branch. The first implementation is deployed successfully. Do not rebuild the website from scratch.

Focus on usability, interactive functionality, and professional data visualization.

1. Add a sticky navigation bar with links to Q1–Q10.
2. Add a compact overview section highlighting the most important findings.
3. Improve typography, spacing, colors, and visual hierarchy.
4. Format currency axis labels using compact notation, such as $100k and $1M.
5. Replace the Q3 line chart with a clearer rank-comparison visualization.
6. Sort the Q4–Q6 bar charts by their corresponding values.
7. Make detailed data tables collapsible while keeping all required information accessible.
8. Improve Q7–Q10 controls and add individual reset buttons.
9. Add a clear partial-year data warning for Q9 when 2026 is selected. Preserve all twelve months and distinguish zero recorded sales from incomplete dataset coverage.
10. Replace the single-bar Q10 chart with a distance distribution histogram and clearly indicate the median distance and matching sales count.
11. Ensure the dashboard works well on desktop and mobile devices.

Preserve all ten questions, existing calculation rules, numerical accuracy, source datasets, and GitHub Pages deployment configuration. Q1–Q6 must remain independent of interactive filters.

Run regression tests to confirm that the existing analytical results remain correct and that Q7–Q10 update dynamically.

Update README.md and AGENT_LOG.md with an accurate record of the improvements and testing performed.

Create a new pull request for my review. Do not merge it yourself.
```

- **Agent produced:** Improved the existing dashboard with sticky question navigation, computed overview cards, compact currency axes, paired horizontal Q3 rank bars, value-sorted Q4–Q6 bars, native collapsible result tables, styled inputs and reset buttons for Q7–Q10, an explicit 2026 partial-year warning, and a one-mile-bin Q10 distance histogram with a median marker. Updated README usability and verification notes.
- **Checked or changed:** Re-ran `node --check app.js` and `python3 scripts/verify_analysis.py`; the established Q1–Q10 results remain unchanged. A Node DOM/Chart.js harness verified Q7–Q10 updates and resets, the twelve Q9 month rows and 2026-only warning, the 286-record Q10 histogram and 1.9-mile median marker, compact `$100k`/`$1M` tick formatting, descending Q4–Q6 chart data, and that Q1–Q6 answers/chart data did not change after interactive filters. An HTML parser verified all ten section anchors, charts, disclosures, and reset controls. One initial Q9 test expectation incorrectly requested a 2026 warning while 2023 was selected; I corrected the test setup and verified both year states.

## 2026-12-04: Adding Part 3 Explore features

- **Asked:**

```text
Continue developing my existing College-Town Home Sales Website based on your latest rubric audit.

This is the second substantive improvement round after the first working dashboard. Start from the latest merged origin/main and create a new feature branch.

The primary objective of this round is to satisfy all ten requirements in Part 3 (Required Features, 50 points).

Implement or verify the following:

1. **Filters and key numbers:** Create a dedicated Explore section with filters for campus area or city, year, number of bedrooms, and price range. Display dynamically updated key metrics, including median sale price and number of sales.

2. **Map filter:** Add an interactive geographic map showing campus or city locations. Selecting a location must filter the related charts, results, and key metrics. Use documented campus landmarks or median sale coordinates for each city.

3. **Range filter:** Add a draggable dual-handle range slider for distance from campus, living area, or year built, with synchronized minimum and maximum numeric inputs. A price slider alone does not satisfy this requirement.

4. **Home feature filter:** Add a filter for garage, basement, or fireplace with four options: Any, Yes, No, and Unknown. Missing values must remain unknown rather than being treated as No.

5. **Shareable filters:** Persist the current filter settings in the page URL. Opening a copied URL must restore the same filtered view.

6. **Side-by-side comparison:** Allow visitors to select two cities or campus areas and compare at least their median sale prices and number of sales side by side.

7. **Sortable table:** Provide a results table with clickable column headers, ascending and descending sorting, and visible sort-direction indicators.

8. **Responsive layout:** Ensure the entire website works on desktop, tablet, and mobile without horizontal page scrolling.

9. **Light and dark modes:** Add a functional theme toggle. All charts, maps, tables, controls, labels, and tooltips must remain readable in both themes.

10. **Data and methods:** Provide a clearly labeled section explaining the price scope, days-on-market calculation, missing-value handling, and dataset citation. Retain at least three different chart types across Q1–Q10.

Important constraints:

- Preserve the existing Q1–Q10 sections and their correct calculations.
- Q1–Q6 must always use the full dataset under the assignment rules and must not be affected by Explore filters.
- Q7–Q10 must retain functional visitor-controlled inputs and dynamically update both written answers and charts.
- Follow all data rules in docs/data_description_sheet.md and AGENTS.md.
- Preserve the original source dataset.
- Preserve the existing working GitHub Pages deployment configuration.
- Do not introduce unnecessary frameworks or dependencies.
- Maintain the existing professional visual design and improve the styling of new components.
- Include loading states and friendly no-results messages.
- Use a free, open-source font and consistent visual styling.

Testing requirements:

- Independently verify all ten graded questions against the original dataset.
- Test all new filters, map interactions, slider synchronization, URL restoration, comparison controls, table sorting, and theme switching.
- Test boundary values, missing values, empty results, and mobile layouts.
- Verify that Q1–Q6 remain unaffected by interactive filters.
- Report any tests that cannot actually be performed in your environment. Do not claim unperformed tests passed.

When finished, create a separate pull request with a clear description of the implemented features, design improvements, and validation results.

Report the status of each of the ten Part 3 requirements individually.

Do not merge the pull request. Wait for my review.
```

- **Agent produced:** Started `feature/explore-required-features` from `origin/main` and added a separate Explore section with campus/city/year/bedroom/arbitrary-price filters, a distance range with synchronized sliders and numeric fields, a four-state basement filter, metrics, charts, median-coordinate city map markers, two-location comparison, sortable results, URL-persisted dashboard/filter/theme/sort state, a light/dark toggle, and a Data & methods section. Added responsive styles and the open-source DM Sans font while keeping the static Q1–Q6 calculation path and existing Q7–Q10 logic separate. Added an independent Explore verifier and a dependency-free Node DOM/map/chart interaction harness.
- **Checked or changed:** `python3 scripts/verify_analysis.py` independently recalculated Q1–Q10 and exercised Explore city/campus/year/bedroom filters, `$123,456–$234,567` bounds, inclusive exact price/distance endpoints, Unknown/Yes/No basement values, and no-results cases. `node scripts/test_dashboard.js` passed checks for Explore filters, map-driven filtering, range synchronization, URL save/restore, two-location comparison, ascending/descending table indicators, themes and chart colors, Q1–Q6 isolation, and Q7–Q10 updates. Playwright measured document widths of 390, 768, and 1440 pixels at those respective viewport widths; none had horizontal page overflow. The first Python Unknown-value check compared blank values directly with the string `unknown`, so it failed; I corrected the independent verifier to map blanks to Unknown, matching the required UI semantics. A full real-browser dataset/map/chart load was not possible: the file URL blocks CSV fetches, external CDN requests failed DNS resolution, and permission to start a local preview server was denied. The GitHub Pages workflow and source dataset remain unchanged.

## 2026-12-04: Adding Insights and third design round

- **Asked:**

```text
Continue from the latest merged origin/main, including PR #4. This is the third formal improvement round after the first working dashboard.

Preserve all existing working features, source datasets, deployment configuration, and correct Q1–Q10 calculations. Do not rebuild the website from scratch.

Complete the following tasks:

1. Add an Insights section with two separately labeled responses of 150–300 words each.

P1 — Data quality:
- Select a documented data-quality issue from the “Five things that will bite you” section of docs/data_description_sheet.md.
- Quantify its actual impact using the source dataset.
- Compare numerical results before and after applying the relevant data-quality rule.
- Include at least one supporting chart or table.
- Ensure all reported numbers are independently verified.

P2 — Working with a coding agent:
- Compare using GitHub Copilot cloud agent with performing the analysis manually using pandas or SQL in a Jupyter notebook.
- Use specific examples from the actual project history, including independent Python verification, iterative pull requests, interactive dashboard development, and the basement-filter mismatch discovered during testing.
- Explain the advantages, limitations, and preferred workflow.
- Do not invent personal experiences or claim that the student personally performed actions completed by the agent. Flag any statements that require the student's confirmation.

2. Perform a third meaningful design and polish round:
- Highlight the winning cities or campus areas in relevant charts using a distinct accent color, including all ties.
- Improve Q3 ranking visualization so rank changes are immediately understandable.
- Improve chart label readability, spacing, typography, and consistent number formatting.
- Ensure chart titles, axis labels, tooltips, and legends are clear.
- Improve dark-mode contrast and mobile usability.
- Add Insights to the sticky navigation.
- Preserve the existing professional visual identity.

3. Conduct a final rubric-based verification:
- Verify all ten graded questions against independent calculations.
- Test Q7–Q10 with multiple input combinations, including boundary values and empty results.
- Verify that Q1–Q6 remain unaffected by interactive filters.
- Verify all ten required features in Part 3.
- Check README accuracy, dataset citations, and the repository's live-site URL.
- Report any browser or network tests that cannot actually be performed.

4. Create a separate pull request documenting this third improvement round, the Insights section, design changes, and validation results.

Provide a final rubric audit covering all five grading categories, totaling 140 points. Clearly distinguish verified requirements from unverified requirements.

Do not merge the pull request. Wait for my review.
```

- **Agent produced:** Confirmed PR #4 was merged at `30000bc` and created `feature/insights-design-round3` from that updated `origin/main`. Added separately labeled P1 and P2 Insights responses, with a data-derived P1 price-scope chart/table and explicit disclosure that student preference requires confirmation. Added a tie-aware accent to the relevant Q1, Q2, Q4–Q9 charts; replaced Q3's paired-rank bars with signed rank-change bars and a gain/no-change/lower-rank legend; improved chart typography, label wrapping, spacing, and responsive heights. Updated README verification and limitations.
- **Checked or changed:** `python3 scripts/verify_analysis.py` independently confirmed 35,442 total prices, 35,371 valid-price sales, 40 under $10,000 (4 below $1,000, including one zero), 31 over $5,000,000, all-row mean `$509,380.43`, valid-price mean `$500,972.19` (down `$8,408.24`, or 1.65%), median `$410,000` in both scopes, and `$333,574,039` total for excluded price records. It verified all Q1–Q10 outputs and Q3 rank movements (Athens +2; Madison and State College -1). `node scripts/test_dashboard.js` passed checks for data-derived P1 metrics and table/chart, every tied chart winner, Q3 signed rank values, all Q1–Q6 filter isolation, Explore and theme interactions, and Q7–Q10 input, chart, answer, and reset behavior. The HTML word-count check measured P1 at 206 words and P2 at 269 words. Playwright measured no page-level horizontal overflow at 390px, 768px, and 1440px. Review caught an initial P1 chart draft assigning a price scale to the category axis; I corrected it so price is the numeric axis and the measure labels are categorical. The public repo is confirmed and the homepage field matches the README URL; the Pages workflow for merged main had a successful run. Direct live-site and CDN/chart/map runtime checks remain unverified because outbound DNS fails and `file://` prevents CSV fetch; the attempted local preview server was denied. No source dataset or Pages workflow was edited.
