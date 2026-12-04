# Sentra — Personal Engineering & Interview Notes

## 1. File Map (Kahan Kya Hai)
- `backend/pom.xml` — Project dependencies (Web, JPA, PostgreSQL, Flyway)
- `backend/src/main/resources/application.properties` — Server port, DB URL, credentials, Flyway & Hibernate settings
- `backend/src/main/resources/db/migration/V1__init_sentra_schema.sql` — Database tables & indexes (managed by Flyway)
- `backend/src/main/java/com/sentra/SentraBackendApplication.java` — Main entry point (`@SpringBootApplication`, `@EnableScheduling`)

## 2. Key "Why" Decisions (Interview Prep)
- **Why Flyway instead of Hibernate `ddl-auto=update`?** Flyway acts as version control for the database schema. Hibernate is set to `validate` so the app fails fast if Java entities don't match PostgreSQL tables.
- **Why `TIMESTAMPTZ`?** Stores timestamps with time zone (UTC internally) so local Windows (IST) and AWS servers (UTC) never have time-shift bugs.
- **Why `@Scheduled` vs Frontend Polling?** `@Scheduled` runs inside the backend every 30s even if the browser is closed. Polling runs in React every 15s to refresh the UI.
- **Why 3-Layer Architecture?** Controller (HTTP/JSON) -> Service (business logic/alert rules) -> Repository (DB queries) keeps code clean and testable.

## 3. Real Errors Fixed (Troubleshooting Log)
- **PowerShell `npm.ps1` blocked:** Execution policy blocked `npm`. Fixed safely by using `npm.cmd` without weakening system security.
- **`psql` not recognized:** PostgreSQL `bin` folder wasn't in `PATH`. Fixed by running `& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres`.
- **`mvn` not recognized:** Used Spring Initializr to generate the project with Maven Wrapper (`.\mvnw.cmd`), so no separate global Maven install is needed.


Har line ka exact kaam aur kyun likhi hai:

spring.application.name=sentra-backend: Logs mein app ka naam dikhata hai.

server.port=8080: Embedded Tomcat server ko port 8080 par chalata hai.

spring.datasource.url: PostgreSQL ka address (localhost, port 5432, aur tumhara sentra database). ${DB_URL:...} ka matlab hai agar future mein AWS par environment variable set karoge toh wo use hoga, warna local default chalega.

spring.datasource.username / password: Database mein login karne ke credentials.

spring.jpa.hibernate.ddl-auto=validate: Hibernate ko bolta hai "khud koi table mat banana ya badalna—sirf check karna ki Java classes aur PostgreSQL tables match karte hain ya nahi."

spring.jpa.show-sql=false: Console ko clean rakhta hai taki har 30 second mein SQL queries print hokar screen na bharein.

spring.flyway.enabled=true & locations: Flyway ko on karta hai aur batata hai ki SQL files db/migration folder mein rakhi hain.

Flyway SQL File Banao (V1__init_sentra_schema.sql)

id BIGSERIAL PRIMARY KEY: Har row ko ek unique, auto-incrementing 64-bit number deta hai (time-series data zyada hota hai, isliye bada number BIGSERIAL liya).

DOUBLE PRECISION NOT NULL: Decimal numbers store karne ke liye (jaise 42.75% CPU). NOT NULL ensure karta hai ki koi khali/corrupt data save na ho.

TIMESTAMPTZ NOT NULL DEFAULT NOW(): Timestamp ko time zone ke saath store karta hai (UTC mein), taki Windows (IST) aur AWS (UTC) mein time mismatch na ho.

CREATE INDEX ... DESC: Dashboard jab "last 1 hour" ya "active alerts" maangega, toh PostgreSQL poora table scan karne ke bajaye seedha latest rows par jump karega.

step 3

Step 3 woh part tha jahan Sentra ne live CPU/RAM ko memory mein dikhane se aage badh kar PostgreSQL (system_metrics_history table) mein permanently save karna shuru kiya—har 30 second mein—aur us saved data ko padhne ke liye /api/v1/system/metrics/history endpoint banaya.

Iske peeche 4 files kaam karti hain. Inhe ek simple chain ki tarah samjho:

1. SystemMetricsHistory.java — Table ka Java Mirror (Entity)
Kya karta hai: PostgreSQL ki system_metrics_history table ki har row ko Java ke ek object mein represent karta hai (id, cpuUsage, ramUsage, totalMemoryMb, usedMemoryMb, availableMemoryMb, recordedAt).

Kyun zaroori hai: Java seedha SQL rows nahi samajhta; JPA is class ke @Column tags dekh kar Java object aur PostgreSQL row ke beech translation karta hai.

2. SystemMetricsHistoryRepository.java — Database Storekeeper
Kya karta hai: JpaRepository extend karta hai aur findByRecordedAtAfterOrderByRecordedAtAsc(Instant since) method deta hai.

Kyun zaroori hai: Tumhe raw SQL likhne ki zaroorat nahi padti. Spring Data JPA method ke naam se hi query bana deta hai ki since time ke baad ke saare records purane-se-naye (Asc) order mein la do.

3. SystemMetricsHistoryCollector.java — Background Alarm Clock
Kya karta hai: @Component + @Scheduled(fixedRate = 30000) laga kar har 30,000 ms (30 seconds) mein metricsService.getCurrentMetrics() call karta hai aur result ko historyRepository.save(...) ke zariye PostgreSQL mein insert kar deta hai.

Kyun zaroori hai: Agar collector na ho, toh browser band hone par ya user ke page na kholne par koi data record hi nahi hoga. @Scheduled backend ke andar chupchap timeline build karta rehta hai.

4. SystemMetricsController.java — History API Endpoint (/metrics/history)
Kya karta hai: GET /api/v1/system/metrics/history?range=1h (ya 24h) handle karta hai. range ke hisaab se Instant.now().minus(...) se start time nikalta hai aur repository se matching records JSON array mein return karta hai.

Kyun zaroori hai: React dashboard jab 1-hour ya 24-hour line chart draw karega, toh use sirf ek point nahi, balki ek time-series list chahiye hogi—yahi endpoint wo list deta hai.

Poora Flow Ek Nazar Mein (Every 30s)
Collector (@Scheduled 30s) → SystemMetricsService (live CPU/RAM) → HistoryRepository.save() → PostgreSQL (system_metrics_history) → GET /api/v1/system/metrics/history → JSON Array

Interview mein 2-line answer:

"A background @Scheduled job samples host CPU and RAM every 30 seconds and persists time-series records to PostgreSQL via Spring Data JPA. The /metrics/history endpoint queries a time window (1h or 24h) using an indexed timestamp column so charts load fast."