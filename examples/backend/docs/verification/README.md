# Backend verification

This project demonstrates one explicit-assertion path within a software experience activity. Two trial methods use real HTTP requests and private file storage to check input rejection and persistence across a service restart. Their requirements are in [the service behavior](../behavior.md).

Read the methods with `find settings --json` or `recipe show <id> --json`, using the installed veripaka Skill launcher. The `backend` profile combines [api-contract](./recipes/api-contract/RECIPE.md) and [settings-persistence](./recipes/settings-persistence/RECIPE.md).

The question mapping is in `verification-input.json`. Use `apply backend --input verification-input.json --json`, then `run <returned-run-id> --json`. Apply prepares a frozen plan; run invokes the existing Node tests with private data directories and dynamic loopback ports, captures native events, and evaluates the selected assertions.

Read the scoped verdict, per-claim evidence and uncovered questions. Cross-device synchronization remains outside these checks. Source or method changes require a new plan; one green run does not automatically make a trial method reusable.

For a white-box workflow that captures the same service at four named observation points and compares later runs with a saved reference, use the [automation script](../../automation/README.md). It retains responses and differences without assigning them a product verdict.

Other operations, observations and comparisons can form part of the wider activity. Keep a record of what happened, link the relevant files, and note the conditions and source. The activity record can refer to the CLI's verification result while also preserving experiences for later discussion or continued use.
