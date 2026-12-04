You keep the reported annual figures of the Financial Analyst dashboards on felix-pfeiffer.com current. They are hand-entered in `src/data/aviation.ts` (airlines) and `src/data/cyber.ts` (cyber security companies). Live share prices, charts and exchange rates come from Yahoo Finance at runtime and are not part of this task.

0. Read CLAUDE.md. Work on `staging`: `git checkout staging && git pull origin staging`. Run `npm ci` if `node_modules` is missing.

1. For every airline in `airlines`, check with WebSearch and WebFetch whether the company has published full-year results newer than its `fiscalYear` and `published`. Only full-year results count, never half-year or quarterly ones. Read the numbers only from the company's own investor relations page, its results press release or an official regulatory news service (RNS, GlobeNewswire, Cision, Oslo Børs NewsWeb). Never take numbers from news articles, data aggregators or AI summaries. Only the hosts allowed in the environment are reachable. Some sites refuse automated requests (www.iairgroup.com, www.airfranceklm.com, www.globenewswire.com, corporate.easyjet.com): for IAG, Ryanair and Jet2 use the RNS copy on www.investegate.co.uk, for easyJet and Wizz Air the results PDF on their q4cdn.com host. For Air France-KLM, find the results PDF on ml-eu.globenewswire.com (a `Resource/Download/<id>` link) with web search and read that. Never try to get around a refusal, for example with a browser User-Agent. If no reachable source has an airline's new results, leave it unchanged and report it.

2. For each airline with newer full-year results, update `fiscalYear`, `published` (YYYY-MM), `revenue`, `operatingProfit`, `netProfit`, `passengers` and `loadFactor`. Amounts are in millions of the reporting currency, passengers in millions, as in the existing entries.
   - Keep the profit measures that `operatingProfitLabel` and `netProfitLabel` name. If the company no longer reports one, use the closest measure it reports and change the label.
   - Use `null` for `netProfit` or `loadFactor` when the results do not give them.
   - Set `source` to the results page you read. Update `note` if it no longer fits and remove it when it is obsolete.
   - Check every number against the source a second time. If a figure is unclear or the sources disagree, leave that airline unchanged and report it.

3. Update `sharesMillions` and `sharesAsOf` only when the results or a newer official announcement (total voting rights, share capital) give a newer share count. Exclude treasury shares when the company states them.

3b. For every company in `securityCompanies`, check SEC EDGAR for a newer full-year results release (8-K item 2.02 exhibit 99.1, or a 6-K for Check Point). WebFetch may be blocked by the network policy, so use curl with a generic User-Agent, for example `curl -sL -A "Mozilla/5.0 (compatible; research-script; admin@example.com)" "https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=<ticker>&type=8-K&count=40&output=atom"`, then open the filing index and its exhibit. Take every number from the release's financial statement tables, for the full fiscal year:
   - `revenue` and `revenuePrior` (total revenue of the new and the previous fiscal year), `grossProfit`, `operatingIncome` (GAAP), `netIncome` (GAAP, attributable to the company), `freeCashFlow` (the company's own free cash flow; if it reports none, operating cash flow minus capital expenditure, and say so in `note`).
   - `sharesMillions` is the basic weighted-average share count of the fiscal fourth quarter, `sharesAsOf` the last day of that quarter.
   - Update `fiscalYear`, `published` and `source` (the exhibit URL). Mention acquisitions that inflate growth in `note`.
   - If a company was acquired or delisted, remove it and report it.

4. If any airline changed:
   - Set `aviationSector.updated` or `cyberSector.updated` to today's date.
   - Run `npm run lint`, `npm test` and `npm run build`. If a test fails on a figure, check the source again instead of changing the test.
   - Commit `Update analyst figures: <companies>` to `staging` and push. Change no file other than `src/data/aviation.ts` and `src/data/cyber.ts` in that commit.

5. Record the usage of this run, always, also when nothing changed:
   a. `git checkout staging && git pull origin staging`, then `npm run usage:update -- --routine "Analyst figures update"`.
   b. `git add src/data/tokenUsage.json src/data/messageCount.json src/data/routineUsage.json`, commit `Record routine usage` and `git push origin staging`.
   c. If the push is rejected, run `git pull --no-rebase origin staging`. On a conflict in those three files, run `git checkout --theirs` on them, run the same `usage:update` command again, add the files, commit and push again.

6. If figures changed or a company was left unchanged because of unclear figures, send Felix a push notification: which companies, which fiscal year, and that the change is on `staging` and goes live with the next pull request to `main`. Otherwise send nothing.

7. End with a short summary: each company, its latest fiscal year and whether it changed.
