# Scripts

`verify_analysis.py` independently calculates the dashboard's analyses from `data/college_town_home_sales.csv` using Python's standard library. Run it from the repository root with `python3 scripts/verify_analysis.py`; it prints summary values and tests several Q7–Q10 input combinations. It does not write or modify any dataset file.

Scripts that make data files for the site go here. An example is a script that writes a small JSON summary from `data/college_town_home_sales.csv`, so the site doesn't have to load the full 9 MB file.

If the site reads a file that a script made, commit both the script and the file it makes. Say in the main README how to run the script, so anyone can rerun it and get the same file.

Unless you switch to a framework that needs a build step (and update `.github/workflows/pages.yml` to match), the site must work as committed: GitHub Pages publishes the files as they are.
