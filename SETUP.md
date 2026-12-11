# Notes App: Full Setup Guide (Java Spring Boot + HTML, Jenkins + Render + GitHub Pages)

Two repos:
- notes-backend  -> Jenkins CI/CD -> Render (Docker)
- notes-frontend -> GitHub Actions -> GitHub Pages

API endpoints:
| Method | URL                  | Use                        |
|--------|----------------------|----------------------------|
| GET    | /api/notes           | list all                   |
| GET    | /api/notes?q=word    | search title/content       |
| POST   | /api/notes           | add  {title, content}      |
| PUT    | /api/notes/{id}      | edit {title, content}      |
| DELETE | /api/notes/{id}      | delete                     |

## 0. Local la run panni paaru (optional)
Backend: cd notes-backend && mvn spring-boot:run   (http://localhost:8080)
Frontend: notes-frontend/index.html ah browser la open pannu

## 1. Backend: GitHub push
cd notes-backend
git init
git add .
git commit -m "Initial commit: notes backend"
git branch -M main
git remote add origin https://github.com/<username>/notes-backend.git
git push -u origin main

## 2. Backend: Render setup
1. render.com -> New -> Web Service -> GitHub repo "notes-backend" select pannu
2. Runtime: Docker (Dockerfile auto detect aagum). Instance: Free
3. Environment variable: CORS_ORIGIN = https://<username>.github.io  (frontend URL, step 5 aprom update pannalaam)
4. Settings -> Build & Deploy -> Auto-Deploy = "No" (Jenkins mattum deploy trigger pannanum, double deploy venam)
5. Settings -> Deploy Hook -> URL copy pannu (Jenkins ku thevai)
6. Create pannina URL: https://notes-backend-xxxx.onrender.com  (idhu frontend ku thevai)

## 3. Jenkins setup
1. Jenkins install pannu (Java 17 venum). Plugins: Git, Pipeline, Credentials Binding, JUnit
2. Manage Jenkins -> Tools:
   - JDK: name = JDK17  (install automatically or path kudu)
   - Maven: name = Maven3
3. Manage Jenkins -> Credentials -> Global -> Add:
   - Kind: Secret text, Secret: <Render deploy hook URL>, ID: render-deploy-hook
4. New Item -> "notes-backend" -> Multibranch Pipeline
   - Branch Source: GitHub, repo URL kudu (private repo na credentials add pannu)
   - Build Configuration: by Jenkinsfile
5. Scan Repository Now -> main branch build aagum
   (Jenkinsfile la "branch 'main'" irukradhunaala Multibranch Pipeline thaan use pannanum)

Auto trigger:
- Jenkins public URL irundha: GitHub repo -> Settings -> Webhooks -> http://<jenkins-url>/github-webhook/
- Local Jenkins na: Jenkinsfile la pollSCM irukku, every 2 min check pannum
  (Multibranch la "Scan Multibranch Pipeline Triggers" -> Periodically if not otherwise run -> 2 minutes set pannu)

## 4. Frontend: config.js update
notes-frontend/config.js la:
const API_BASE_URL = "https://notes-backend-xxxx.onrender.com";

## 5. Frontend: GitHub push + Pages
cd notes-frontend
git init
git add .
git commit -m "Initial commit: notes frontend"
git branch -M main
git remote add origin https://github.com/<username>/notes-frontend.git
git push -u origin main

GitHub repo -> Settings -> Pages -> Source = "GitHub Actions"
Actions tab la workflow run aagum. Site URL: https://<username>.github.io/notes-frontend/

## 6. CORS finalize
Render -> Environment -> CORS_ORIGIN = https://<username>.github.io   (path illa, origin mattum)
Save pannina auto redeploy aagum.

## Flow summary
Backend code change -> git push -> Jenkins build + test -> Render deploy hook -> live
Frontend code change -> git push -> GitHub Actions -> GitHub Pages -> live

## Notes / Troubleshooting
- Render free tier 15 min idle aana sleep aagum, first request 30-60 sec edukkum.
- H2 in-memory DB: restart aana data poidum. Permanent venum na Render PostgreSQL add panni
  spring-boot starter + postgres driver mathanum (later upgrade).
- CORS error vandha: CORS_ORIGIN la trailing slash illama exact origin irukka check pannu.
- Jenkins "mvn: not found": Tools la Maven3 name correct ah irukka paaru.
- Jenkins Docker/Linux agent la "sh" use pannurom, Windows Jenkins na "sh" ku badhula "bat" use pannu.
