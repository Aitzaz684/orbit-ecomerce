# Orbit | Full stack practice store

## 1. Windows par pehli dafa run karo

Node.js 24 install karo. ZIP extract karo. VS Code mein Orbit folder kholo jahan package.json hai. Terminal > New Terminal mein ek ek command chalao.

    node -v
    npm ci
    npm run dev

PowerShell agar npm.ps1 block kare to npm ki jagah npm.cmd likho. Pehli build mein thora waqt lagega. ".env not found. Continuing without it." local mode mein normal hai.

Browser mein http://127.0.0.1:5000 kholo. Terminal chalta rehne do. Frontend aur backend dono isi address par chalte hain. Code edit karne ke baad Ctrl+C dabao aur npm run dev dobara chalao. Sirf restart ke liye npm start bhi chalega. Automated API checks ke liye npm test chalao.

## 2. Order try karo

Sign in > Create account. Test email aur unique 10+ character password use karo. Print ke + par click karo. Checkout mein Demo User, 03000000000 aur House 12 Test Street Lahore likho. Place order > View my orders. Cash on delivery simulation hai. Card charge ya courier booking nahi hoti. Test data hi use karo.

Local mode mein data local.json mein rahega. Yeh private file hai. Isay share mat karo. Browser mein bag isi device par save hota hai.

## 3. Local admin

Apna account pehle banao. Server Ctrl+C se band karo. Neeche example ki jagah apna registered email likho.

    npm run admin -- demo@example.org
    npm start

Refresh karo aur zaroorat ho to login karo. Account > Manage orders se status badlo. Account > New print mein 8 built-in designs mein se select karo. Product ke neeche Edit print se title, price aur design badlo ya listing remove karo.

## 4. Code samjho

- frontend/main.jsx mein React components, SVG prints, state aur fetch requests hain.
- frontend/style.css mobile aur desktop styling hai.
- backend/server.js mein Express API, password hashing, sessions aur permissions hain.
- backend/store.js local file ya MongoDB select karta hai. Products pehli dafa khud add ho jate hain.
- backend/test.js temporary folder mein orders aur login check karta hai.

## 5. GitHub

GitHub par empty repo orbit-store banao. Orbit folder ke terminal mein commands chalao. USERNAME replace karo.

    git init
    git add .
    git status

Check karo ke .env, local.json aur node_modules staged list mein na hon. .env.example blank template hai.

    git commit -m "Build Orbit store"
    git branch -M main
    git remote add origin https://github.com/USERNAME/orbit-store.git
    git push -u origin main

## 6. Render + MongoDB Atlas

Ek Render Web Service dono parts serve karegi. Vercel aur CORS setup ki zaroorat nahi.

1. https://www.mongodb.com/atlas par cluster banao. Database user ko orbit database ke liye readWrite do. Connect > Drivers se URI copy karo. Password placeholder replace karo aur special characters URL encode karo. URI ko GitHub ya chat mein paste mat karo.
2. https://dashboard.render.com par New > Web Service mein GitHub repo connect karo. Branch main, runtime Node, Root Directory blank agar package.json repo ki root mein hai. Build Command mein npm ci --include=dev && npm run build likho. Start Command npm start hai.
3. Render environment mein NODE_VERSION ko 24.24.0, NODE_ENV ko production aur MONGO_URI ko Atlas ki poori connection string par set karo. PORT platform provide karega. Service create karo.
4. Render service ki Connect > Outbound IP ranges ko Atlas Network Access ki IP Access List mein add karo. Pehla deploy database timeout se fail ho to allowlist apply hone ke baad Manual Deploy karo.
5. HTTPS service URL ke end mein /api/products laga kar JSON check karo. Phir main URL par signup aur order test karo. Local file se accounts aur orders automatic migrate nahi hote.
6. Live admin ke liye apne banaye hue account se login confirm karo. Atlas ke orbit database mein users collection kholo. Sirf apne verified record mein admin ko Boolean true karo. Refresh karo. Unknown account ko admin mat banana. Local admin command Atlas par kaam nahi karti.
7. Changes ke liye git add . phir git commit -m "Update store" phir git push chalao. Render mein auto-deploy enabled ho to naya build check karo.

Optional local Atlas test ke liye .env.example ko .env mein copy karo aur test cluster ka MONGO_URI set karo. Apni current IP Atlas mein allow karo aur restart karo. Live credentials test ke liye use mat karo.

## Scope

Portfolio aur deployment practice ke liye demo hai. Real customers se pehle email verification, password recovery, stock management, duplicate order protection, privacy controls, monitoring aur backups add aur test karo. Cloudinary upload ya payment gateway included nahi hain.
