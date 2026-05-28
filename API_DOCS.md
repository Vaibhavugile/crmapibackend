# CRM Platform API Docs

Base URL:

http://localhost:5000/api

---

# Authentication

All APIs require API key.

Send header:

x-api-key: YOUR_API_KEY

Example:

x-api-key: sk_live_dornew_123456

---

# Leads API

GET /leads

Returns latest leads ordered by activity.

## Query Params

| Param | Type | Default | Description |
|---|---|---|---|
| limit | number | 50 | Number of leads |
| cursor | string | null | Pagination cursor |
| search | string | "" | Phone prefix search |

---

## Example Request

GET /api/leads?limit=50

Headers:

x-api-key: sk_live_dornew_123456

---

## Example Response

{
  "success": true,
  "count": 50,
  "nextCursor": "...",
  "leads": []
}

---

# Recent Calls API

GET /recent-calls

Returns latest calls.

## Query Params

| Param | Type | Default | Description |
|---|---|---|---|
| days | number | 2 | Days filter |
| limit | number | 20 | Number of calls |
| cursor | string | null | Pagination cursor |

---

## Example Request

GET /api/recent-calls?days=2

Headers:

x-api-key: sk_live_dornew_123456

---

## Example Response

{
  "success": true,
  "count": 20,
  "nextCursor": "...",
  "calls": []
}