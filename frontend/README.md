# TraiSki - Frontend

The website for the TraiSki LMS: the student, teacher and admin portals, built
with React 19, Vite and Tailwind CSS. It talks to the backend API in
`../backend` (see the main README for first-time setup).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site at http://localhost:5173 (the backend must be running on port 4000) |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the built `dist/` to check it before deploying |
| `npm run lint` | Checks the code with ESLint |

## Connecting to the backend

In development the site calls `http://localhost:4000/api`. For a production
build, set `VITE_API_URL` (see `.env.example`) when the API is on another site;
leave it unset when the API is served from the same site under `/api`.

## Folders (in `src/`)

| Folder | Contents |
|---|---|
| `pages/admin`, `pages/teacher`, `pages/student` | The screens of each portal |
| `pages/shared` | Screens every role uses: notifications, legal information, not found |
| `components` | Parts shared by the portals: header, sidebar, sign-in, dialogs |
| `hooks` | Shared behaviour: data stores, idle sign-out, paging |
| `contexts` | Data shared across a portal's pages |
| `utils` | The API calls (`api.js` and one file per portal), the Excel class-record export and date helpers |
| `data` | The cover image shown for each subject |
