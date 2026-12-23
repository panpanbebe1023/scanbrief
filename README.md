# Scanbrief

Review a security scan in your browser without setting up a server or connecting to a code host. Scanbrief reads existing JSON reports. It does not scan a codebase or verify individual findings.

## Try it in a minute

1. Download the project, extract it and open **index.html** in a modern browser. The viewer works offline and has no runtime dependencies.
2. Select **Critical** in the severity chart. The fictional storefront report has two critical findings.
3. Open **Missing authorization check**, choose **In review** and save the status.
4. Select **Export CSV** to download the two matching rows. Select **Reset** to return to all 24.

Charts always show the complete report. The table and CSV follow the current filters across all pages. Search matches words in the title, path, line number, category and ID. The chart shows the five largest categories. All categories remain available in the filter.

## Import a report

Use **Import JSON**. Files are limited to 5 MiB and 10,000 rows. A successful import replaces your current review. An invalid file leaves it intact.

### Plain JSON

```json
{
  "project": "storefront",
  "date": "2026-12-18",
  "findings": [
    {
      "id": "DEMO-1",
      "title": "Verbose error response",
      "severity": "Medium",
      "category": "Data exposure",
      "file": "src/errors.ts",
      "line": 28,
      "status": "Open",
      "description": "An internal path appears in a sample response.",
      "recommendation": "Review the public error format."
    }
  ]
}
```

Only the findings array and each nonempty title are required. Severity accepts Critical, High, Medium, Low, Info or Unknown, ignoring case. Missing or unfamiliar severity appears as Unknown. Review labels are Open, In review and Resolved. Unrecognized labels start as Open. Each record counts once, including duplicates.

### GitLab SAST JSON

The importer reads a subset of the [GitLab security report format](https://docs.gitlab.com/development/integrations/secure/). It uses `vulnerabilities[]`, name or message, severity, description, solution, location.file, location.start_line and the first named CWE identifier when available. If a CWE is absent, the category falls back to the report's category field. This is a viewer, not a schema validator. It does not interpret scan success, merge duplicate alerts, or sync issue state. Review the original job results before drawing conclusions from an empty report.

The [GitLab-shaped example](examples/gitlab-sast.json) is a synthetic fragment for testing. The full [storefront example](examples/storefront.json) uses plain JSON. Native Fortify FPR, PDF, SARIF and CSV input are unsupported.

## Handling reports

- Reports are read in browser memory. The viewer has no upload endpoint, analytics, external scripts or persistent storage. Use the local copy for offline review.
- Status changes last until the page reloads or another report replaces it. Export your review first. CSV is for sharing or analysis and cannot be reimported.
- Only use reports you are authorized to process. File names, descriptions and exports can contain confidential information. Keep them out of public repositories, issues and screenshots.
- The viewer quotes CSV fields and prefixes common formula-like values with an apostrophe. Treat unfamiliar exports as untrusted data and import spreadsheet columns as text.

## Develop

Use Node.js 22 or newer. No dependency installation is needed. From the project directory run

```sh
node --test
node build.js
```

Edit the files in **src/** and regenerate **index.html** with the build command. The checked-in HTML bundles the CSS, script and fictional data so one file works offline. The tests cover totals, filter combinations, parsing, limits, export formatting and review state.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) for the review checklist. Useful additions include more synthetic report fixtures, accessibility improvements and additional import formats.

## License

[MIT](LICENSE)
