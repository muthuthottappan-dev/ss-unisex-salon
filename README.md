# SS Unisex Salon — Villapuram, Madurai

Responsive, client-side single-page web application for **SS Unisex Salon** (Aruppukottai Rd, Villapuram, Madurai – 625012).  
Built with clean HTML, Tailwind CSS (CDN), custom CSS, and jQuery — zero backend required.

## Features
- **Live Editable Catalog (`catalog.json`):** All **48 real services** (22 Men's with Surya, 26 Women's & Combos with Sangeetha), Special Offer banner, stylists, opening hours, Instagram link, Lookbook items, and Google Reviews (`5.0★ / 16 reviews`).
- **WhatsApp Appointment Booking:** Auto-selects **Surya** for Men and **Sangeetha** for Women, dynamically removes time slots 5 minutes before their start time (e.g., `8:00 PM` closes at `7:55 PM`), validates input, opens WhatsApp with a formatted booking message, and provides a backup confirmation modal.
- **Responsive Mobile-First Design:** Horizontal snap carousels for Lookbook and Reviews on mobile, 2-tier audience + category chip filtering, and crisp layouts from mobile (`390px`) to desktop monitors (`1440px+`).

## Updating Services, Prices or Reviews
Edit [`catalog.json`](./catalog.json), commit/upload the change, and refresh the site:
- Change `price`, `duration`, or `description` on any service.
- Set `"active": false` to temporarily hide a service.
- Add real salon photos inside `assets/` and set `"image": "assets/your-photo.jpg"` on any item inside `gallery`.
- Optionally set `reviews.liveFeedUrl` to a Google Places API JSON proxy (e.g. a Cloudflare Worker / Pages Function) for live auto-synced reviews.

## Deploy to GitHub Pages
1. Push all files (`index.html`, `style.css`, `script.js`, `catalog.json`, `assets/`) to your GitHub repository on branch `main`.
2. Go to **Settings → Pages → Build and deployment**.
3. Select **Deploy from a branch**, choose **`main`** and **`/ (root)`**, and click **Save**.
4. Your site will be live at `https://<your-username>.github.io/<repo-name>/`.

## Local Preview
Because `catalog.json` is loaded via `fetch()`, preview locally over HTTP rather than opening `index.html` via `file://`:
```bash
python3 -m http.server 8000
```
Then visit `http://127.0.0.1:8000/`.
