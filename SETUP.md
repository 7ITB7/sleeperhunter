# Sleeper Hunter: setup

Open the app at https://7itb7.github.io/sleeperhunter/. It starts in **Demo mode** with made-up listings, so you can see how it works before connecting anything.

Every marketplace is optional. Start with the easy ones and add eBay when you have 20 minutes.

| Marketplace | What it finds | What you need | Time |
|---|---|---|---|
| Reverb | Music gear listed under what the same model usually asks | Nothing | 0 min |
| GSA Auctions | Government surplus lots with few bidders, priced against eBay | Free api.data.gov key + the relay from step 4 | 2 min after the relay |
| Discogs | The cheapest copy of a record far under Discogs' own suggested price | Free Discogs token, plus your Discogs seller settings filled in | 5 min |
| eBay | New Buy It Now listings far under up to 150 live listings of the same thing, plus misspelled listings | Free eBay developer keys + a free Cloudflare relay | 20 min |
| AI (optional) | Second Sight, Comp Check, Break the lot | OpenRouter key (or Anthropic key) | 2 min |

Keys are saved only in your browser. Backups never include them.

---

## 1. Reverb (no key)

Settings → Reverb → **Test Reverb**. If it says ✓, you're done. If it fails, Reverb is refusing this web page directly. Set up the relay in step 4 and the app will go through it automatically.

## 2. GSA Auctions (government surplus)

1. Go to https://api.data.gov/signup/ and enter your name and email. The key arrives by email right away.
2. Settings → GSA Auctions → paste the key → **Test GSA**. GSA doesn't answer web pages directly, so this works once your relay (step 4) is saved.

Without an eBay search on the watch, GSA hits are "sleepers": lots matching your words with zero or one bidder. With an "eBay search used to price it" on the watch and eBay keys on the relay, each lot's current bid is compared with live eBay prices. Remember GSA items are usually pick-up only. The pick-up city shows on each hit.

## 3. Discogs (records)

1. Sign in at discogs.com → Settings → **Developers** → **Generate new token**.
2. Settings → Discogs → paste the token → **Test Discogs**.
3. Discogs only shares its suggested prices with accounts that have **seller settings** filled in (Settings → Seller Settings). If you don't want to do that, type a **Your value $** on each Discogs watch instead.

## 4. eBay (and the relay)

eBay won't talk to a web page directly, so a tiny free server (a Cloudflare Worker) holds your eBay keys and asks eBay for you. If you already made the TRIPWIRE relay, skip to 4c and just paste the new code.

### 4a. eBay developer keys
1. Go to https://developer.ebay.com and sign in with your normal eBay account (or join, it's free).
2. Open **Application Keysets** and create a **Production** keyset. eBay asks about "Marketplace Account Deletion" notifications. Choose the option saying you **don't store eBay user data** (this app doesn't), and it will exempt you.
3. Copy the **App ID (Client ID)** and **Cert ID (Client Secret)**.

### 4b. Cloudflare account
Sign up free at https://dash.cloudflare.com/sign-up.

### 4c. The relay
1. Cloudflare dashboard → **Workers & Pages** → **Create** → **Create Worker**. Name it something like `sleeper`. Deploy the starter, then **Edit code**.
2. Delete what's there and paste everything from `worker.js` in this repo. **Deploy**.
3. Worker → **Settings** → **Variables and Secrets** → add:
   - `EBAY_CLIENT_ID` = your App ID
   - `EBAY_CLIENT_SECRET` = your Cert ID (choose **Secret**)
   - `SCAN_KEY` = any password you make up
   - `ALLOW_ORIGIN` = `https://7itb7.github.io` (optional; stops other sites using your relay)
4. Copy the Worker's address, like `https://sleeper.yourname.workers.dev`.
5. In the app: Settings → eBay + relay → paste the address and your SCAN_KEY → **Test relay**. It should say "relay v2 OK".

eBay gives about 5,000 searches a day for free. A watch uses one or two searches per check, plus one to refresh its comparables every few hours, so 6 watches every 4 minutes fits comfortably.

## 5. AI (optional)

Everything works without AI. AI adds three tools:

- **Second Sight** looks at the listing photo, not the title, and tells you when the picture shows something worth more than the seller wrote (a maker's mark, a rarer variant, an extra in the background), or warns when it looks fake.
- **Comp Check** reads the comparable listings and throws out the ones that aren't really the same item, then recomputes the value. Turn on "Comp Check new hits" to have it run before a hit alerts you. It's text only and costs a fraction of a cent.
- **Break the lot** splits a box or bundle into the pieces worth selling alone and prices each one, from live eBay listings when your relay is set.

Paste an OpenRouter key (https://openrouter.ai/keys) in Settings → AI. The default model, `google/gemini-2.5-flash`, is cheap and reads photos. The **Daily AI call limit** stops spending at a number you choose.

The **Lab** tab runs Second Sight and Break the lot on anything you paste: Facebook Marketplace, ShopGoodwill, HiBid, estate sales, yard sales.

## Using it

1. **Watches**: pick a marketplace, tap a preset or type a search, save. Narrow searches price better.
2. **Arm** (top right): the radar checks every watch on a loop (every 4 minutes by default) and beeps, vibrates and notifies on a hit. The page must stay open. On an iPhone, add it to your Home Screen.
3. Each hit shows the price, how far under the typical price it is, the flip profit after eBay fees, and the **price ruler**: every grey tick is a similar listing, the white line is the typical price, the bright dot is this one.
4. **Open** to buy on the marketplace yourself, **Sold** to check eBay sold prices, **Save** to keep it in Finds, **×** to pass.

Sleeper Hunter only finds and flags. It never buys or bids.

### Tuning
- **Min gap %** (40): how far under the typical price a listing must be.
- **Min flip profit $** (15): after the resale fee and your ship-out cost.
- **Asking→sold factor** (0.80): marketplaces share asking prices, not sold prices, so the typical asking price is scaled down.
- **Always skip** list: reprints, "you pick", boxes only, for parts and similar traps are skipped by default.

## The old version

Sleeper Hunter Classic (link lists, Tells, Appraise, full Finds ledger) is still at https://7itb7.github.io/sleeperhunter/classic.html. Both versions share the same Finds list.
