# Learning StockFlow

## First walkthrough

1. Receive ten USB-C units, issue seven, then repeat the issue to demonstrate rollback.
2. Open public/app.js and trace the handler. StockFlow.java routes requests, validates a signed delta and commits a balance update together with a history row. The UI highlights quantities at or below each reorder point.
3. Follow the data. items uses SKU as the primary key and stores quantity. moves references it and records an identity number, signed change and timestamp.
4. Read test.cjs and change a sample input. Predict the result before running it.

## One-minute pitch

I built StockFlow to help users receive or issue inventory by SKU. Choose a reorder point for each SKU. Java’s HTTP server serves the UI. JDBC sends SQL to the embedded H2 database. StockFlow.java routes requests, validates a signed delta and commits a balance update together with a history row. The UI highlights quantities at or below each reorder point. Two issues can compete for the last units. A synchronized handler serializes access to one connection and SQL checks the remaining balance in the update. For a quick demo, here is what I would do. Receive ten USB-C units, issue seven, then repeat the issue to demonstrate rollback. I used browser automation to check the main workflow and a narrow screen. This is a single-operator local tool without user roles or multi-server support. I would add operator identities for multi-user deployments.

## Interview practice

### 1. What problem does it solve?

Receive or issue inventory by SKU. Choose a reorder point for each SKU.

### 2. Who would use it?

Receive ten USB-C units, issue seven, then repeat the issue to demonstrate rollback.

### 3. What technologies did you choose?

Java’s HTTP server serves the UI. JDBC sends SQL to the embedded H2 database.

### 4. Where do you start reading?

Start with public/index.html and locate the control for the demo. Find its event handler in public/app.js.

### 5. How does data move?

StockFlow.java routes requests, validates a signed delta and commits a balance update together with a history row. The UI highlights quantities at or below each reorder point.

### 6. What gets stored?

items uses SKU as the primary key and stores quantity. moves references it and records an identity number, signed change and timestamp.

### 7. How does the UI communicate?

GET /stock returns stock|SKU|quantity|threshold and history|SKU|delta|timestamp lines. POST /stock with application/x-stock body USB-C|10 receives units. USB-C|-7 issues seven. A rejected movement returns 400.

### 8. What was a tricky part?

Two issues can compete for the last units. A synchronized handler serializes access to one connection and SQL checks the remaining balance in the update.

### 9. What is atomicity?

Both balance and history are committed together or rolled back together.

### 10. Why a foreign key?

It prevents a movement pointing to an unknown item.

### 11. How is overselling tested?

Two requests try to claim the final three units. Exactly one should succeed.

### 12. How would you reproduce the demo?

Receive ten USB-C units, issue seven, then repeat the issue to demonstrate rollback.

### 13. How do you test the interface?

Run node test.cjs. Playwright starts the app, drives Edge, checks for uncaught page errors and checks horizontal overflow at 390 pixels.

### 14. What is a limitation?

This is a single-operator local tool without user roles or multi-server support.

### 15. What would you build next?

I would add operator identities for multi-user deployments.


## Release walkthrough

Set a reorder point for each SKU. The server stores it in items.reorder_at, defaulting to five for existing inventory. POST /stock accepts USB-C|limit|2 and returns the limit in the fourth stock field. Changing a threshold leaves movement history untouched.
