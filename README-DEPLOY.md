# KitaabExchange ko Render + MongoDB Atlas par live karna (free, card ke bina)

Ye folder deploy karne ke liye taiyaar hai: React ka bana hua build (`client/dist`), Node/Express server (`server/src`), aur `render.yaml` jo Render ko batata hai ki site kaise banani hai.

Total time: 25-30 minute. Koi terminal nahi, koi command nahi. Bas browser.

---

## Pehle sach jaan lo: free me kya milta hai

**Render (free web service)** — card nahi chahiye

| Cheez | Free plan me |
| --- | --- |
| Node app | Haan. Build command aur start command dono set hote hain |
| WebSocket (chat) | Haan, chalta hai |
| Address | `https://kitaabexchange-xxxx.onrender.com` |
| Idle | 15 minute koi visitor na aaye to site band ho jaati hai. Agli baar kholne par wapas aane me **~1 minute** lagta hai. Us waqt Render apna loading page dikhata hai |
| Disk | **Temporary.** Restart, redeploy ya idle shutdown par disk khaali ho jaati hai |
| Persistent disk | Free plan me nahi milta (paid) |
| Ghante | Har mahine 750 instance hours. Site band (idle) hone par ghante nahi katte, isliye ek site aaram se chalti hai |
| Card | Nahi chahiye |

**MongoDB Atlas (Free cluster, pehle M0)** — card nahi chahiye

| Cheez | Free cluster me |
| --- | --- |
| Storage | 0.5 GB (512 MB) |
| Connections | 500 tak |
| Data transfer | 10 GB in / 10 GB out, 7 din me |
| IP allowlist | Haan, `0.0.0.0/0` (kahin se bhi) daal sakte ho. Render ka IP fixed nahi hota, isliye yahi chahiye |
| Card | Nahi chahiye |

> **Iska matlab:** app ka data (books, users, chats) Atlas me rehta hai, wo safe hai. Sirf server ki local disk temporary hai. Isi wajah se PDF notes ab **MongoDB ke andar** (GridFS) save hote hain, disk par nahi — restart ke baad bhi download chalta rehta hai. 17 seeded notes milakar sirf 64 KB hain, 512 MB me bahut jagah hai.

---

## Step 1 — MongoDB Atlas (database) — 8 minute

1. `https://www.mongodb.com/cloud/atlas/register` kholo. Google se sign up kar lo, card nahi maangta.
2. Project banao, phir **Create** > **Free** (M0) chuno. Region wahi rakho jo Free ke liye allowed list me dikhe (Singapore ya Mumbai agar dikhe) — Render Singapore region me hoga.
3. **Database Access** > **Add New Database User**:
   - Username: `kitaab`
   - **Autogenerate Secure Password** dabao, aur wo password **kahin note kar lo**. Dobara nahi dikhega.
4. **Network Access** > **Add IP Address** > **Allow Access from Anywhere** (`0.0.0.0/0`) > Confirm.
   Render ka outbound IP badalta rehta hai, isliye ye step chhodna nahi.
5. **Database** > **Connect** > **Drivers** > connection string copy karo. Aisa dikhega:
   `mongodb+srv://kitaab:<db_password>@cluster0.ab1cd.mongodb.net/?retryWrites=true&w=majority`
6. Usme do badlav karo:
   - `<db_password>` ki jagah apna password (special characters ho to URL-encode karna padta hai, isliye autogenerate wala password use karo).
   - `mongodb.net/` ke baad `kitaabexchange` likh do, aur `?` se pehle. Aise:
   `mongodb+srv://kitaab:YOURPASS@cluster0.ab1cd.mongodb.net/kitaabexchange?retryWrites=true&w=majority`

Ye poori string hi `MONGO_URI` hai. Ise sambhal ke rakho, kisi ko na do.

## Step 2 — Code GitHub par daalo — 6 minute

Render sirf GitHub repo (ya Docker image) se deploy karta hai, seedha zip upload nahi hota. Ye step browser me ho jaata hai:

1. `https://github.com/signup` par account banao (email verify karna padega).
2. Upar right me **+** > **New repository**. Naam `kitaabexchange`, **Public** rakho, **Create repository**.
3. Repo khulne par **uploading an existing file** link dabao (ya **Add file** > **Upload files**).
4. Is folder ko apne laptop par unzip karo, phir `client`, `server`, `uploads`, `scripts`, `render.yaml`, `package.json`, `.env.example`, `README-DEPLOY.md` — sab ek saath drag karke browser me daal do. **`node_modules` folder kabhi upload na karo** (wo Render khud install karta hai).
5. Neeche **Commit changes** dabao.

> Tip: Windows me `render.yaml` aur `.env.example` dot files hain, File Explorer me "Hidden items" on kar lo. `.env.example` na bhi jaaye to koi dikkat nahi, `render.yaml` zaroori hai.

## Step 3 — Render par site banao — 6 minute

1. `https://dashboard.render.com/register` par GitHub se sign in karo (card nahi maangta).
2. **New** > **Blueprint**. Apna `kitaabexchange` repo chuno > **Connect**.
3. Render `render.yaml` padh kar khud settings bhar dega: free plan, Singapore region, build `npm install`, start `npm start`, health check `/api/health`.
4. Wo sirf ek value poochhega: **MONGO_URI**. Step 1 wali poori string paste karo.
5. **Apply** / **Create** dabao. Pehla build 2-4 minute lega.
6. Status **Live** hone par upar diya URL kholo: `https://kitaabexchange-xxxx.onrender.com`

> Agar Blueprint ke bajaye manual karna ho: **New** > **Web Service** > repo chuno > Language Node > Build Command `npm install` > Start Command `npm start` > Plan **Free** > Health Check Path `/api/health` > Environment me `MONGO_URI` daalo > Create.

## Step 4 — Pehli baar site kholna

1. Pehla load 30-60 second le sakta hai: site start hoti hai aur database khud bhar jaata hai (48 books, 17 PDF notes, 14 users). `AUTO_SEED=true` isi kaam ke liye hai.
2. Test: `https://kitaabexchange-xxxx.onrender.com/api/health` par `{"ok":true,...,"database":"connected"}` dikhna chahiye.
3. Database bharne ke baad Render ke **Environment** me `AUTO_SEED` ko `false` kar do (taaki dobara seed na chale), aur service restart kar do.

## Demo logins (viva ke liye)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@kitaabexchange.in` | `Admin@123` |
| Seller | `riya.shah@vivekanandcollege.ac.in` | `Kitaab@123` |
| Buyer | `devansh.trivedi@vivekanandcollege.ac.in` | `Kitaab@123` |

## Sirf tum kar sakte ho (ye main nahi kar sakta)

- Atlas aur Render par **sign up** karna, aur email me aaya verification link kholna.
- Atlas ka **password** banana aur `MONGO_URI` copy karna.
- GitHub par repo banana aur code upload karna.
- Render me `MONGO_URI` paste karna aur **Apply** dabana.

## Kuch galat ho to

| Dikhta hai | Matlab | Fix |
| --- | --- | --- |
| Site 1 minute tak loading page dikhati hai | Free plan idle shutdown | Normal. Thodi der me khul jaayegi |
| Page khulta hai par list khaali | `MONGO_URI` galat, ya Atlas me IP allow nahi | Atlas me `0.0.0.0/0` daalo, password check karo. Server khud retry karta rehta hai |
| `/api/health` par `"database":"disconnected"` | Wahi Atlas wali dikkat | Upar wala fix, phir Render me **Manual Deploy > Restart** |
| Deploy fail, log me `MISSING client/dist/index.html` | Upload me `client` folder chhoot gaya | Repo me `client/dist` dobara upload karo |
| "Free instance hours exhausted" | 750 ghante khatam | Agle mahine 1 tareekh ko reset hota hai |
| PDF download 404 | Note purane build ka hai, file GridFS me nahi | Admin se note dobara upload karwao |

## Free plan ki 3 zaroori baatein

1. 15 minute idle par site band, agli request par ~1 minute me wapas. Viva se pehle ek baar site khol lo taaki warm ho jaaye.
2. Disk temporary hai. Isliye PDF notes MongoDB me hain. Server par koi cheez file me save karne ki aadat na daalo.
3. Render free service par bahut zyada outbound traffic (yaani bahut zyada database calls) aaye to wo suspend kar sakta hai. College demo ke liye koi dikkat nahi.
