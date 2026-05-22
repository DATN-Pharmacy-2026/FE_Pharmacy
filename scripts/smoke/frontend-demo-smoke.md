# Frontend Demo Smoke

Run:
```bash
bash scripts/smoke/frontend-demo-smoke.sh
```

Checks:
- frontend URL reachable
- gateway health endpoint reachable
- login endpoint reachable
- `/auth/me` protected response reachable
- product list endpoint reachable

Env:
- `FRONTEND_BASE_URL` default `http://localhost:5173`
- `API_BASE_URL` default `http://localhost:3000`
