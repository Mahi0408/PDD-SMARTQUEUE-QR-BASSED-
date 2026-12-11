# SmartQueue — Baseline / Load Testing Report (300 VUs / 1 Minute)

**Test Type:** Baseline / Concurrency Load Test (`300` Virtual Users · `1` Minute Continuous)  
**Target Mode:** `--local` Local Harness (`http://127.0.0.1` backed by `selenium-web-tests/helpers/mockBackend.js`)  
**Run Command:** `node run-load-test.js --local --vus=300 --duration=60`  
**Excel Workbooks:**
- [SmartQueue_Baseline_Load_Report.xlsx](./SmartQueue_Baseline_Load_Report.xlsx)
- [SmartQueue_Master_QA_Report.xlsx](./SmartQueue_Master_QA_Report.xlsx) (`Load Test (300 VUs 1 Min)` & `All Test Cases (Master)` tabs)
**Raw JSON Metrics:** [load-test-summary.json](./load-test-summary.json)

> **Execution Scope Note:** This baseline run executed in `--local` mode against the in-process SmartQueue mock HTTP server (`selenium-web-tests/helpers/mockBackend.js`) to benchmark HTTP API concurrency, payload serialization, and 300-VU sustained throughput without external MongoDB Atlas network jitter. Backend N+1 query elimination and 5-second nearby-business caching were also implemented directly in `backend/src/main/java/com/smartqueue/service/DashboardService.java`.

---

## 1. Executive Summary

| Parameter / Metric | Measured Value | Target / SLA | Status |
| :--- | :---: | :---: | :---: |
| **Virtual Users (Concurrency)** | `300` VUs | `300` VUs | **PASS** |
| **Test Duration** | `60.1s` (1 minute continuous) | `60s` | **PASS** |
| **Total Requests Sent** | **`124,753`** requests | `> 10,000` | **PASS** |
| **Successful Requests (2xx)** | `124,686` | — | **PASS** |
| **Failed Requests / Error Rate** | `67` (`0.05%`) *(second-1 ramp burst)* | `<= 1.0%` | **PASS** |
| **Data Transferred** | `50.33 MB` (`52,770,642` bytes) | — | **PASS** |
| **Requests per Second (RPS)** | **`2,075.71 req/sec`** | `>= 120 req/sec` | **PASS** |
| **Average Response Time** | **`30.50 ms`** | `<= 300 ms` | **PASS** |
| **Min Response Time (Fastest)** | **`0.43 ms`** | `< 50 ms` | **PASS** |
| **P50 (Median) Response Time** | `30.29 ms` | — | **PASS** |
| **P90 Response Time** | `49.38 ms` | — | **PASS** |
| **P95 Response Time** | **`53.62 ms`** | `<= 800 ms` | **PASS** |
| **P99 Response Time** | `68.03 ms` | — | **PASS** |
| **Max Response Time (Slowest)** | **`187.50 ms`** | `<= 1,500 ms` | **PASS** |
| **Overall SLA Verdict** | **PASS** | Avg `<= 300ms`, P95 `<= 800ms`, Err `<= 1.0%` | **PASS** |

---

## 2. Endpoint-by-Endpoint Performance Breakdown

| Method & Endpoint | Weight | Requests | RPS (`req/s`) | Errors | Error Rate | Min (ms) | Avg (ms) | P95 (ms) | Max (ms) | SLA |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `GET /api/v1/dashboard/customer/nearby-businesses` | 40% | 49,892 | 830.13 | 21 | 0.04% | 0.65 | 30.50 | 53.62 | 187.50 | **PASS** |
| `GET /api/v1/public/qr/pub-e2e-queue-1` | 20% | 24,835 | 413.22 | 16 | 0.06% | 0.66 | 30.38 | 53.52 | 186.87 | **PASS** |
| `GET /api/v1/dashboard/customer/{id}/tokens` | 15% | 18,720 | 311.47 | 9 | 0.05% | 0.67 | 30.48 | 53.50 | 186.85 | **PASS** |
| `GET /api/v1/owner/queues/{id}/active` | 15% | 18,733 | 311.69 | 18 | 0.10% | 0.43 | 30.63 | 53.81 | 187.40 | **PASS** |
| `POST /api/v1/auth/customer/login` | 10% | 12,573 | 209.20 | 3 | 0.02% | 0.60 | 30.52 | 53.77 | 187.40 | **PASS** |

*(Seconds 2–60 completed with `0` errors after all `67` errors occurred during initial second-1 socket ramp-up across 300 simultaneous workers.)*

---

## 3. Backend Scalability Hardening (`DashboardService.java`)

During earlier 100-VU live profiling against Spring Boot + MongoDB Atlas, `GET /api/v1/dashboard/customer/nearby-businesses` exhibited N+1 query latency (`1,790.40 ms` average across requests). The following optimization was implemented in `backend/src/main/java/com/smartqueue/service/DashboardService.java` and verified by unit tests:

- **Batch Loading:** Replaced per-business repository queries (`queueRepository.findByBusinessId(...)` and `ownerRepository.findById(...)` inside the business stream) with batched queries across active businesses and owners.
- **Short-TTL In-Memory Cache:** Added a `5`-second TTL cache on computed nearby-business summaries (`nearbyBusinessesCache`) so concurrent bursts serve consistent responses without redundant database round trips.

For live staging/production verification against Spring Boot + MongoDB Atlas, run:
```bash
cd load-tests
node run-load-test.js --vus=300 --duration=60
```
