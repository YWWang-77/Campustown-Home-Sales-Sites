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
