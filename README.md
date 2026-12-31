# Radon & Lung Health Explorer
# 11/23/2026

An interactive, single screen visual analytics dashboard exploring county level EPA radon potential and selected lung health indicators across the United States. The dashboard also allows users to explore how these relationships may differ based on whether a county is urban or rural, its median household income, and its poverty rate.

## Project contents

```text
Radon-Explorer/
├── d3/
│   ├── d3.v3.js
│   └── LICENSE
├── data/
│   ├── states-10m.json
│   ├── us-county-radon-zones.csv
│   ├── us-county-radon-zones-prepared.csv
│   ├── county-context.csv
│   ├── ct-towns.csv
│   ├── nci-rates.csv
│   ├── places.csv
│   ├── radon-crosswalk.csv
│   └── dashboard-data.js
├── index.html
├── main.js
├── styles.css
├── preprocessing.ipynb
├── prepare_data.py
└── README.md
```

The state boundary file (`states-10m.json`) is used for the Geographic Overview map. It is stored inside the `data` folder along with the datasets used for the dashboard.

The `us-county-radon-zones-prepared.csv` file contains the final combined dataset used for the visualizations. The `dashboard-data.js` file contains a copy of the prepared data and state boundaries so that the dashboard can be opened locally without needing to run a server.

## Dashboard Interactions

- **Explore radon on the map:** By default, the map shows the percentage of counties in each state classified as EPA Zone 1 (highest radon potential). Users can switch to Zone 2, Zone 3, or any of the five lung health indicators using the dropdown menu. The radon percentages are calculated using all counties in each state, even when filters are applied. The legend stays on a 0–100% scale. Hovering over a state shows the percentage and number of counties in each radon zone.

- **Click a bar to select a zone:** Clicking a bar in the Health by Radon Zone chart selects that radon zone and updates the other county-level visualizations. The map also switches to show the percentage of counties in the selected zone. The selected zone is highlighted, while the other zones remain visible for comparison. If no data is available for a particular bar, it displays a dash. Clicking the same bar again removes the zone selection. Users can also choose a different health indicator, median household income, or poverty rate from the dropdown menu.

- **Group counties:** Users can use the Group by dropdown menu in the Health by Radon Zone chart to compare urban and rural counties, counties with different median household incomes, or counties with different poverty rates within each radon zone. The colors of the points in the scatterplot also change according to the selected grouping. Selecting None returns the bar chart and scatterplot to their original grouping.

- **Use linked zone controls:** The radon-zone dropdowns in the scatterplot and parallel coordinates plot are connected to the bar chart. Changing the zone in one visualization updates the other zone controls and the map. It also clears any previous county brushing while keeping the selected states and county filters.

- **Select states:** Users can click one or more states on the map to explore their county data in the other visualizations. States can also be selected using the Enter or Space key or through the State dropdown menu under County filters. The Reset map button clears the state selections and any previous county brushing while keeping the other filters.

- **Filter counties:** Users can click the County filters button to filter counties based on state, county type, median household income, and poverty rate. Multiple filters can be applied at the same time to explore more specific groups of counties. For example, users can choose to only view rural counties with a median household income below $60,000 and a poverty rate of 15% or higher.

- **Brush counties:** Users can draw a rectangular selection in the scatterplot or PCA plot to focus on certain counties. This updates the active county count, bar chart averages, and correlation matrix. The selected counties are also highlighted in the other county-level plots. On the map, dashed state borders show which states contain brushed counties. Brushing does not change the state radon percentages. Clicking Clear brush removes the brushed selection while keeping the other filters.

- **Explore other relationships:** Users can change the X and Y variables in the scatterplot, rearrange the axes in parallel coordinates by dragging their titles, and hover over chart elements for more information. Users can also switch between Health and Socioeconomic in the correlation matrix. Clicking a cell in the correlation matrix automatically changes the X and Y variables in the scatterplot to the two variables being compared.

- **Explore the PCA projection:** Selecting a radon zone highlights counties in that zone while dimming the others. The PCA projection stays the same so that the zones can still be compared. When a zone is selected, brushing in PCA only selects counties belonging to that zone.

- **View counties:** Users can click the View counties button to see a table containing the individual counties in the current selection along with their reported values. Users can search for a specific county using its name, state abbreviation, or FIPS code. The selected data can also be downloaded as a CSV file using the Export CSV button.

- **How to read:** Users can click the How to read button for additional information on how to interpret the visualizations, what the different radon zones mean, and how the dashboard interactions work.

- **Sources:** Users can click the Sources button to view the different data sources used in the project, along with a brief description of the information obtained from each source. Users can also click the links to visit the original sources.

- **Reset all:** The Reset all button clears the selected states, county brushing, radon-zone filter, and additional county filters. It also resets the selected variables, grouping options, and parallel coordinates axis order, returning the dashboard to its original view.

## Six Visualizations

1. **Geographic Overview:** The map shows the percentage of counties in each state belonging to EPA Radon Zones 1, 2, or 3. Users can also choose a lung health indicator to see population-weighted averages calculated from county data. Selecting states filters the other county-level visualizations, while dashed borders indicate states containing brushed counties.

2. **Health by Radon Zone:** The bar chart compares the average county value of a selected variable across the three EPA radon zones. Each average is calculated without population weighting. The value `n` shows how many counties have reported data and were included in the calculation. Users can also group the bars by county type, median household income, or poverty rate to compare these groups within each radon zone.

3. **County-Level Relationships Scatterplot:** By default, the scatterplot compares EPA radon zones on the X-axis with lung cancer incidence rates on the Y-axis. Each point represents a county and is colored according to its radon zone. Users can change the variables being compared and group the points by county type, median household income, or poverty rate. Users can also brush groups of points to explore those counties in the other visualizations.

4. **Correlation Matrix:** The matrix shows Pearson correlations between the selected variables using counties that have reported values for both variables being compared. Users can switch between health indicators and socioeconomic variables to explore different relationships. It updates based on the selected states, county filters, radon zone, and brushed counties. Its color scale goes from orange (−1) to cream (0) to purple (+1).

5. **Parallel Coordinates:** This plot compares counties across five health indicators. Counties missing any of these values are excluded because they do not have a complete profile. Normally, the plot displays up to 260 county profiles selected through a consistent sampling method based on state and radon zone. When users brush counties, all selected counties with complete profiles are shown as faint lines. Up to 60 representative profiles are highlighted more clearly to make the plot easier to read. If fewer than 260 complete profiles are brushed, the remaining space is filled with sampled background profiles. These highlighted profiles are examples of the selected data. The axis scales are based on all complete counties in the current state, county filter, and zone selection.

6. **PCA Projection:** PCA takes the five standardized health indicators and reduces them to two principal components, allowing counties to be compared in a two-dimensional plot. Selecting different states or changing the county filters recalculates the projection using those counties. However, selecting a radon zone only highlights its points without recalculating PCA, making it easier to compare zones within the selected states.

## Data Preprocessing

The dataset contains 3,143 counties and county equivalents across the 50 states and Washington, D.C.

The five lung health indicators used in this project are:

- Adult Smoking Prevalence (%)
- Adult Asthma Prevalence (%)
- COPD Prevalence (%)
- Lung Cancer Incidence Rate (per 100,000 people)
- Lung Cancer Death Rate (per 100,000 people)

Additional variables were included to explore whether the relationships between radon potential and lung health differed based on other characteristics of a county.

- Rural-Urban Continuum Code
- Median Household Income
- Poverty Rate (%)

The different datasets were combined using each county's five-digit FIPS code. The FIPS codes were kept as strings so that any leading zeros would not be removed.

While comparing the original dataset with the National Cancer Institute's State Cancer Profiles data, I found that the original lung cancer incidence column contained the lower limits of the 95% confidence intervals instead of the actual reported incidence rates. The incidence rates were updated using the reported values from the National Cancer Institute.

The original dataset was kept separately, and the updated values were included in the prepared dataset used for the visualizations.

Some counties also had different names or FIPS codes across the datasets due to geographic boundary and county name changes. These differences were taken into account when combining the datasets.

The final dataset contains:

- 3,143 counties with EPA radon zone classifications.
- 3,143 counties with smoking, asthma, and COPD prevalence estimates.
- 2,864 counties with reported lung cancer incidence rates.
- 2,723 counties with reported lung cancer death rates.
- 3,134 counties with median household income and poverty estimates.
- 2,718 counties with complete data for all five lung health indicators.

Missing values were left blank and excluded from calculations that required those values.

## Important Calculations

**Map — Radon Potential**

For each state, the percentage of counties in an EPA radon zone is calculated as:

`100 × (counties in the selected radon zone within the state) / (total counties in the state)`

These percentages always use all counties in the state, even when users select states, apply county filters, filter by radon zone, or brush counties. This keeps the percentages consistent when comparing states.

**Map — Lung Health**

When a lung health indicator is selected, the map calculates a population-weighted average using counties that have reported values for that indicator.

`sum(county metric × county population) / sum(population of counties reporting that metric)`

Counties with missing values for the selected indicator are left out of the calculation. These results are estimates calculated from county data and should not be treated as official state-level health estimates.

The lung health map takes the selected states and additional county filters into account. Selecting a radon zone or brushing counties does not change these averages.

**Bar Chart**

For each radon zone, the bar chart calculates the unweighted average of the selected variable using counties with reported values.

`sum(reported county values) / number of reporting counties`

The value `n` represents the number of counties included in that average. The calculation also takes the current state selections, county filters, and county brushing into account.

When a grouping option is selected, the averages are calculated separately for each group within each radon zone.

**County Type, Income, and Poverty Groupings**

The 2023 Rural-Urban Continuum Codes (RUCC) were used to group counties based on whether they were metropolitan or nonmetropolitan.

- Urban/Metropolitan — RUCC 1–3
- Rural/Nonmetropolitan — RUCC 4–9

Median household income was separated into two groups.

- Below $60,000
- $60,000 or higher

Poverty rates were also separated into two groups.

- Below 15%
- 15% or higher

The income and poverty cutoffs were chosen to allow users to compare different groups of counties within each radon zone. They are not official classifications for determining health risks.

Counties with unavailable grouping information are excluded from the grouped bar chart averages. They are displayed in gray in the scatterplot if they have reported values for both variables being plotted.

**Scatterplot**

When EPA radon zone is selected as the X-axis, the points are slightly spread out horizontally within each zone to prevent too many points from overlapping.

The horizontal position of a point within a particular radon zone does not represent a higher or lower radon concentration. All the counties within that zone belong to the same EPA radon classification.

**Correlation Matrix**

Each cell calculates Pearson's correlation coefficient between two variables using counties that have valid values for both variables.

Because some counties have missing data, the number of counties used in the calculation may differ from one correlation to another.

The Health option includes all five lung health indicators. The Socioeconomic option includes smoking prevalence, median household income, poverty rate, lung cancer incidence rate, and lung cancer death rate.

**Parallel Coordinates**

The plot uses counties with complete data for all five health indicators. Each axis is scaled using all complete counties in the currently selected states, county filters, and radon zone, even if only a sample of profiles is displayed. This prevents the axis scales from changing when users brush counties.

Each health indicator also has its own numerical scale, so the slopes of the lines should not be directly compared across different variables.

**PCA**

PCA uses counties with complete data. The five variables are standardized using their means and standard deviations. The program then calculates a covariance matrix and uses a Jacobi eigensolver to find the eigenvalues and eigenvectors.

The standardized county data is projected onto the first two principal components (PC1 and PC2). The plot also shows the percentage of total variance explained by each component.

With no filters applied, PC1 explains approximately 71.0% of the total variance, while PC2 explains approximately 14.7%. Together, the first two principal components explain approximately 85.7% of the total variance.

When users select different states or apply additional county filters, PCA is recalculated using the counties that meet those selections. Selecting a radon zone only highlights the counties belonging to that zone. This allows the different radon zones to be compared using the same projection.

## Data Sources

- **[U.S. Environmental Protection Agency (EPA)](https://www.epa.gov/radon/epa-map-radon-zones-0)** — Used for the county-level radon zone classifications and the interpretation of each radon zone.

- **[CDC PLACES — 2025 Release](https://catalog.data.gov/dataset/places-county-data-gis-friendly-format-2025-release)** — Used for county-level adult smoking, asthma, and COPD prevalence estimates, along with population data.

- **[CDC PLACES — 2024 Release](https://catalog.data.gov/dataset/places-county-data-gis-friendly-format-2024-release-e4f6f)** — Used for counties in Kentucky, Pennsylvania, and Loving County, Texas, where the corresponding 2025 release data was unavailable.

- **[National Cancer Institute — State Cancer Profiles](https://statecancerprofiles.cancer.gov/)** — Used for county-level age-adjusted lung and bronchus cancer incidence rates from 2019–2023 and death rates from 2020–2024.

- **[USDA Rural-Urban Continuum Codes](https://ers.usda.gov/data-products/rural-urban-continuum-codes/documentation)** — Used to determine the metropolitan and nonmetropolitan classifications of counties.

- **[National Cancer Institute — SEER Rural-Urban Continuum Codes](https://seer.cancer.gov/seerstat/variables/countyattribs/Rural.Urban.Continuum.Codes.1974.1983.1993.2003.2013.2023.pdf)** — Used to obtain the 2023 Rural-Urban Continuum Code for each county.

- **[U.S. Census Bureau — Small Area Income and Poverty Estimates (SAIPE)](https://www.census.gov/data/datasets/2023/demo/saipe/2023-state-and-county.html)** — Used for the 2023 county-level median household income and poverty estimates.

- **[U.S. Census Bureau — County Boundary Changes](https://www.census.gov/programs-surveys/geography/technical-documentation/county-changes.2010.html)** — Used to account for changes in county names, boundaries, and FIPS codes when combining the different datasets.

- **[U.S. Census Bureau — Connecticut County Subdivision Crosswalk](https://www2.census.gov/geo/docs/reference/ct_change/ct_cou_to_cousub_crosswalk.txt)** and **[2023 Town Population Estimates](https://www2.census.gov/programs-surveys/popest/datasets/2020-2023/cities/totals/sub-est2023_9.csv)** — Used to account for the differences between Connecticut's original eight counties and its nine planning regions.

## Interpretation Limitations

EPA radon zones describe the general radon potential of a county. They do not tell us the actual radon concentration inside a home, measured in pCi/L, or how much radon a person is exposed to. Even if a state has many Zone 3 counties, that does not automatically mean its homes are safe from radon. Individual homes should still be tested.

The state radon percentages represent the proportion of counties in each zone. They do not represent the percentage of the state's population exposed to radon or actual measured radon levels.

The smoking, asthma, and COPD data from CDC PLACES are model-based estimates of prevalence in small geographic areas. They should not be interpreted as exact counts of people diagnosed with these conditions.

Some county-level cancer data from NCI is missing or suppressed, especially when the number of reported cases is too small. Missing values are not replaced with zero or estimated cancer rates.

The different datasets also cover different reporting years. Because of this, the health indicators, income, and poverty estimates may not represent the exact same time period.

Connecticut's county-level prevalence estimates were calculated using its planning regions and town populations because of changes in how Connecticut's geographic areas are reported. Six county equivalents in Alaska also use historical EPA radon classifications due to county boundary changes.

The urban and rural classifications are based on metropolitan and nonmetropolitan county classifications. A metropolitan county can still contain rural areas, just as a nonmetropolitan county can contain urban areas.

The population-weighted lung health averages shown on the map are calculated from county-level data. They are intended for comparison and should not be treated as official state-level health estimates.

Finally, the correlation matrix and PCA are used to explore patterns and relationships in the data. They do not prove that one factor causes another. Geographic differences in lung health can be influenced by many factors beyond radon, such as smoking, age, income, poverty, occupational exposure, and access to healthcare.

Also, because PCA displays only the first two principal components, some information from the original five variables may not be visible in the projection.

# Credit

- Dataset searching, initial ideas, and design/visualization choices were decided/made by me
- Rough starter implementation of the code was done using the free version of ChatGPT
- Modifications were done with VSCode's GitHub Copilot Chat after my review.
- Various modifications were also done manually by me