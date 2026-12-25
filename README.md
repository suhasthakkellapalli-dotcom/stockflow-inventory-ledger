# StockFlow · Stock movement

Receive or issue inventory by SKU. Choose a reorder point for each SKU.

## Try this feature

Set a reorder point for each SKU. The server stores it in items.reorder_at, defaulting to five for existing inventory. POST /stock accepts USB-C|limit|2 and returns the limit in the fourth stock field. Changing a threshold leaves movement history untouched.

## Quick demonstration

Receive ten USB-C units, issue seven, then repeat the issue to demonstrate rollback.

![Example session](preview.png)

## Run locally

Open PowerShell in this folder. Use JDK 24. STOCK_DB optionally overrides jdbc:h2:./stock.

```powershell
Invoke-WebRequest https://repo.maven.apache.org/maven2/com/h2database/h2/2.3.232/h2-2.3.232.jar -OutFile h2.jar
javac StockFlow.java
java -cp ".;h2.jar" StockFlow
```

Open http://127.0.0.1:4313 and stop the process with Ctrl+C. Keep this learning application local.

## Architecture and features

Java’s HTTP server serves the UI. JDBC sends SQL to the embedded H2 database.

StockFlow.java routes requests, validates a signed delta and commits a balance update together with a history row. The UI highlights quantities at or below the configured reorder point.

- public/index.html defines controls and labels.
- public/style.css handles responsive cards and narrow screens.
- public/app.js handles user events, results and failures.
- test.cjs drives the browser and regenerates preview.png from example data.

### Data model

items uses SKU as the primary key and stores quantity. moves references it and records an identity number, signed change and timestamp.

### API

GET /stock returns stock|SKU|quantity|threshold and history|SKU|delta|timestamp lines. POST /stock with application/x-stock body USB-C|10 receives units. USB-C|-7 issues seven. A rejected movement returns 400.

### Engineering decisions

Two issues can compete for the last units. A synchronized handler serializes access to one connection and SQL checks the remaining balance in the update.

## Tests

Install Node 24 and Microsoft Edge. Stop the app first. Use the same terminal and runtime environment as above.

```powershell
npm install --no-save --package-lock=false playwright-core@1.66.1
node test.cjs
```

## Limitations and next steps

This is a single-operator local tool without user roles or multi-server support. Operator identities and role checks would support a shared deployment.

See [interview guide](INTERVIEW.md).
