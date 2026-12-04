# Run Connected Practice on your local n8n

## 1. Unpack
Unzip `connected-practice-local-n8n.zip` anywhere on your machine.

## 2. Install & start (pack runtime)
```sh
cd connected-practice/runtime
cp .env.example .env
# edit .env with YOUR emails/passwords (do not share this file)
npm install
npm run doctor
npm run start
```
Open http://127.0.0.1:5678 on the same machine.

## 3. Owner setup
- First run: create your own n8n owner in the UI (your admin email/password).
- Optional second account: fill `.env`, then `npm run ensure-users`.

## 4. Import Gate workflow
With n8n running:
```sh
npm run import-workflow
```
Activate **Connected Practice Gate** in the n8n UI.

## 5. Or import into an n8n you already run
In your existing n8n: **Workflows → Import from file** and choose:
`connected-practice/runtime/workflows/connected-practice.json`

## Notes
- Teaching only — no estate side effects in the shipped workflow.
- Canvas dry-run (no n8n): open `connected-practice/index.html`.
