## Stage 0: Foundation
- [x] Name chosen
- [x] Repo created (MIT license, .gitignore)
- [x] Folder structure in place
- [x] README skeleton written
- [x] First commit pushed

## Stage 1: Opportunities
- [x] Data model defined
- [x] Listing page with search and filters
- [x] Styling and landing page
- [x] Committed and pushed

## Stage 2: Database and hosting
- [ ] Supabase project created
- [ ] Opportunities table and sample data
- [ ] Site reads from the database
- [ ] Deployed live on Vercel

## Stage 2: Database and hosting
- [x] Supabase project created
- [x] Opportunities table and sample data
- [x] Row Level Security (read-only public access), verified with a negative test
- [x] Site reads from the database
- [x] Deployed live on Vercel

## Stage 3: Scam checker (rules)
- [x] Rule engine, negation handling, Check an offer page, live tests passed

## Stage 4: Reporting and moderation
### Part A: Public reporting
- [x] Threat model
- [x] reports table with RLS, column-level grants and constraints
- [x] Report form with honeypot and consent
- [x] Negative security tests passed
### Part B: Moderation
- [ ] Admin account and admins table
- [ ] Policies so only admins can read and review reports
- [ ] Admin login and review page

## Stage 4: Reporting and moderation
- [x] All parts complete; security tests A-D passed

## Stage 5: Security hardening
### Part A: Static hardening
- [x] Supabase library self-hosted with version and hash recorded
- [x] Security headers added
- [x] CSP rolled out (report-only, then enforced)
- [x] Header scan completed
### Part B: Server-side reporting gateway
- [ ] Rate limiting
- [ ] Bot protection
### Part C: Admin MFA and security write-up
- [ ] Two-factor login for admins
- [ ] SECURITY.md