# KAAM-SETU — Render AI Environment Configuration Guide

## 1. Which Render Service Needs the Key
Add the API key **only** to your **Backend Web Service** (`kaam-setu-backend`), never to the Frontend Static Site (`VITE_*` variables are bundled into browser JavaScript).

## 2. Exact Environment Variables

| Variable Name | Required | Value / Example |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Yes (for live AI)** | Your Google Gemini API key (entered in Render Dashboard → Environment) |
| `AI_MODEL` | Optional | `gemini-2.0-flash` (default) |
| `AI_TIMEOUT_MS` | Optional | `8000` (default) |

## 3. Step-by-Step Setup in Render
1. Open **Render Dashboard** → select `kaam-setu-backend` → **Environment**.
2. Click **Add Environment Variable**, set Key = `GEMINI_API_KEY`, paste your key as Value, and click **Save Changes**.
3. Trigger a deploy (**Manual Deploy → Deploy latest commit** or push to your connected GitHub branch).
4. Once live, verify configuration without exposing secrets:
   - `GET https://<your-backend>.onrender.com/api/v1/ai/status`
   - Expected: `{"configured":true,"provider":"google-gemini","model":"gemini-2.0-flash",...}`
5. Sign in as `ADMIN` in the frontend → **Admin Console** → click **Test Live AI Connectivity** (calls `POST /api/v1/ai/status/test`) to confirm `Live AI connectivity succeeded!`.
6. Test in UI:
   - **Find Workers:** Enter *"Need an electrician in Hyderabad"* and click **Extract Filters** (look for `[ai]` mode).
   - **Post Job / Add Project:** Use the Description Assistant and verify **Approve & Use Description**.
