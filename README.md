# Glow Beauty

A hair-and-beauty store like moooham.com: categories, products, a blog, a
contact page, user accounts, and admin management. The site works in Persian
and English (RTL), with several color themes. Prices are in Toman.

- **Backend:** FastAPI (Python)
- **Frontend:** React 18 + Vite, responsive on desktop and mobile
- **Data:** JSON file (`store.json`), seeded from `data.py`
- **Admin panel:** `/admin`

## Features

- Shop with categories, search, product detail pages, quick view, cart, wishlist
- Blog with bilingual posts
- Contact form. Messages are saved and shown in the admin panel
- User registration and login (password is hashed)
- Prices in Toman for both languages
- Five themes: Light (Blush), Midnight (dark), Rose, Lavender, Sage
- Products and categories can each hold several images and videos
- Admin panel: products, categories, and contact messages

## Run with Docker (recommended)

```bash
./run.sh
```

`run.sh` checks the port, moves to the next free port if needed, then starts
Docker Compose. The default host port is `8080`. To set the first port
yourself:

```bash
APP_PORT=8080 docker compose up --build
```

Open `http://localhost:8080`. Admin panel: `http://localhost:8080/admin`.

Environment variables (`.env` or shell):

| Name             | Default    | Meaning                |
| ---------------- | ---------- | ---------------------- |
| `APP_PORT`       | `8080`     | Host port for the app  |
| `ADMIN_PASSWORD` | `admin123` | Admin panel password   |

Data is kept in a Docker volume (`glow_data`), so changes survive restarts.

## Run locally (no Docker)

```bash
pip install -r requirements.txt
cd frontend && npm install && npm run build && cd ..
uvicorn main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`. If port 8000 is busy, use another:
`uvicorn main:app --port 8001`.

### Frontend development (hot reload)

Terminal 1:

```bash
uvicorn main:app --port 8000
```

Terminal 2:

```bash
cd frontend && npm run dev
```

Vite serves the UI on `http://localhost:5173` and proxies `/api` to port 8000.

## Admin panel

Open `/admin` and sign in with `ADMIN_PASSWORD` (default `admin123`).
Change the password before you deploy:

```bash
ADMIN_PASSWORD='a-strong-password' ./run.sh
```

Tabs:

- **Dashboard:** counts for products, categories, users, messages, average price
- **Products:** add, edit, delete. Set both languages, Toman prices, and media
- **Categories:** add, edit, delete. Set both languages, emoji, and media
- **Messages:** messages from the contact page

### Images and videos

Media is added by URL. Paste the direct link of an image (`.jpg`, `.png`,
`.webp`) or a video (`.mp4`, `.webm`), choose the type, and press Add. Add as
many as you need (up to 12 per product or category). The store shows the first
item in cards and a gallery on the product page.

You can also upload files to any static host (or a folder) and paste the URL.

Admin sessions are kept in memory, so a server restart signs everyone out.

## API

| Method | Path                          | Description                    |
| ------ | ----------------------------- | ------------------------------ |
| GET    | `/api/categories?lang=fa`     | Categories (localized)         |
| GET    | `/api/products?lang=fa`       | Products (localized)           |
| GET    | `/api/products?category=...`  | Filter by category             |
| GET    | `/api/products?search=...`    | Search names and descriptions  |
| GET    | `/api/products/{id}`          | One product                    |
| GET    | `/api/blog?lang=fa`           | Blog posts                     |
| GET    | `/api/blog/{slug}?lang=fa`    | One blog post                  |
| POST   | `/api/contact`                | Send a contact message         |
| POST   | `/api/auth/register`          | Create a user account          |
| POST   | `/api/auth/login`             | User login                     |
| GET    | `/api/auth/me`                | Current user                   |
| POST   | `/api/auth/logout`            | User logout                    |
| POST   | `/api/admin/login`            | Admin login (password)         |
| GET    | `/api/admin/products`         | All products (both languages)  |
| POST   | `/api/admin/products`         | Create a product               |
| PUT    | `/api/admin/products/{id}`    | Update a product               |
| DELETE | `/api/admin/products/{id}`    | Delete a product               |
| GET    | `/api/admin/categories`       | Categories with product counts |
| POST   | `/api/admin/categories`       | Create a category              |
| PUT    | `/api/admin/categories/{id}`  | Update a category              |
| DELETE | `/api/admin/categories/{id}`  | Delete an empty category       |
| GET    | `/api/admin/messages`         | Contact messages               |
| GET    | `/api/admin/stats`            | Store summary                  |

Language is chosen by `?lang=en|fa` or the `Accept-Language` header.

## Notes

- This is a demo shop. Checkout does not process payments.
- `store.json` holds live data. Delete it to reset to the seed in `data.py`.
- User and admin sessions are stored in memory.
- Themes are saved in the browser (localStorage) and apply to the whole site.
