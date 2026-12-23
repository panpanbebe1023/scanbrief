# Contributing to Scanbrief

Report a problem with the browser version, steps to reproduce, expected result and actual result. Use fictional data only. For security-sensitive problems, contact the maintainer privately before sharing details.

## Making changes

1. Create a branch focused on one change. Edit the source files instead of editing the generated page directly.
2. For a new report shape, add a minimal synthetic example and tests for both valid and malformed rows. Keep imported strings as text.
3. Run `node --test` and `node build.js`. Commit the regenerated page alongside your changes.
4. Open the HTML locally. Check the default sample, combined filters, an empty result, a status change, CSV export and both JSON examples. Verify keyboard access and a narrow screen.
5. In the pull request, describe the user problem, test results and any format limitations.

Keep the viewer usable offline. Avoid network dependencies and persistent report storage. Never attach a real scan or confidential source code.
