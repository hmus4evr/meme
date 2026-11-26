# شات حمزة 💞 ميمي

موقع شات خاص بين شخصين (أنت وميمي) يعمل **مجاناً وللأبد بدون أي فلوس**.

- شاشة دخول بكلمة سر.
- زر "نسيت كلمة السر" يدخلك لو كتبت عيد ميلادك وعيد ميلاده.
- كل واحد يختار اسمه (حمزة / ميمي) والرسائل تظهر باسمه.
- شات لحظي (Live) بين جهازين مختلفين.

---

## 📁 الملفات

| الملف | وظيفته |
|---|---|
| `index.html` | الصفحة الرئيسية (الشاشات كلها) |
| `style.css` | التصميم والألوان |
| `app.js` | منطق كلمات السر + الشات |
| `firebase-config.js` | ⚠️ **هنا تحط مفاتيح Firebase بتاعتك** |
| `database.rules.json` | قواعد الأمان لقاعدة البيانات |
| `README.md` | الشرح ده |

---

## 🔧 خطوة 1: عمل حساب Firebase (مجاني — بدون بطاقة بنكية)

1. افتح <https://console.firebase.google.com> وسجّل دخول بحساب Google (مجاني).
2. اضغط **Add project** (أو **Create a project**).
3. سمّي المشروع أي اسم، مثلاً `chatna`.
4. في خانة Google Analytics **اعملها Off** (مش محتاجينها) واضغط **Create project**.
5. استنى ثواني لحد ما المشروع يتعمل، وبعدين اضغط **Continue**.

> Firebase هي اللي هتخزّن الرسائل وترسّلها لحظياً بينك وبينها. الخطة المجانية (Spark) مجانية للأبد وبدون أي بطاقة.

---

## 🔗 خطوة 2: تفعيل قاعدة البيانات (Realtime Database)

1. من القائمة الجانبية على الشمال، اضغط **Build** ثم **Realtime Database**.
2. اضغط **Create Database**.
3. اختار أي موقع (يفضّل `europe-west1` أو `us-central1`).
4. في خطوة الأمان اختار **Start in test mode** (هنتظبطها بعدين) واضغط **Enable**.

### 📌 مهم جداً — عشان تشتغل للأبد بدون ما تتقفل
وضع "test mode" بيقفل لوحده بعد 30 يوم. عشان تخليه يشتغل للأبد:

1. في صفحة Realtime Database، افتح تاب **Rules** (أعلى الصفحة).
2. امسح اللي موجود وحط مكانه:
   ```json
   {
     "rules": {
       ".read": true,
       ".write": true
     }
   }
   ```
3. اضغط **Publish**.

> (نفس الكلام موجود جاهز في ملف `database.rules.json`.)

---

## 🔑 خطوة 3: نسخ مفاتيح مشروعك

1. من صفحة المشروع، اضغط على أيقونة ⚙️ (الإعدادات) ثم **Project settings**.
2. اضغط **Add app** واختار أيقونة الويب `</>` (Web).
3. اكتب أي اسم (مثلاً `chatna-web`) واضغط **Register app**.
4. هتظهر لك قطعة كود فيها `const firebaseConfig = { ... }`.
5. افتح ملف **`firebase-config.js`** والصق القيم اللي ظهرتلك مكان الكلمات المؤقتة:

   | في الملف | حط مكانه |
   |---|---|
   | `PASTE_YOUR_API_KEY_HERE` | قيمة `apiKey` |
   | `YOUR_PROJECT_ID` | قيمة `projectId` (في كل الأماكن) |
   | `PASTE_YOUR_SENDER_ID_HERE` | قيمة `messagingSenderId` |
   | `PASTE_YOUR_APP_ID_HERE` | قيمة `appId` |

   يعني مثلاً لو ظهرلك:
   ```js
   const firebaseConfig = {
     apiKey: "AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz1234567",
     authDomain: "chatna.firebaseapp.com",
     databaseURL: "https://chatna-default-rtdb.firebaseio.com",
     projectId: "chatna",
     storageBucket: "chatna.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcd1234efgh5678"
   };
   ```
   انسخ القيم دي وخلّي `firebase-config.js` يبقى شكله:
   ```js
   const FIREBASE_CONFIG = {
     apiKey: "AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz1234567",
     authDomain: "chatna.firebaseapp.com",
     databaseURL: "https://chatna-default-rtdb.firebaseio.com",
     projectId: "chatna",
     storageBucket: "chatna.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcd1234efgh5678"
   };
   ```

---

## 🌐 خطوة 4: رفع الموقع (مجاني للأبد)

### الطريقة الأسهل: Netlify Drop
1. افتح <https://app.netlify.com/drop> وسجّل دخول (مجاني).
2. اسحب مجلد `chat-site` كامل وانزله في الصفحة.
3. خلال ثواني هيديك رابط جاهز تقدر تبعته لميمي. 🎉

### أو GitHub Pages
1. ارفع ملفات مجلد `chat-site` على GitHub (مستودع عام أو خاص).
2. من **Settings → Pages** فعّل النشر من الفرع الرئيسي.
3. هيطلع رابط زي `https://اسمك.github.io/اسم-المستودع/`.

---

## 🔐 كيف بيشتغل الدخول؟

- **كلمات السر** المقبولة: `احب ميمي`، `اعشق ميمي`، `23/6/2011`، `2/9/2011`، `كيف افسي`.
- **نسيت كلمة السر**: بيدخل عيد ميلاد حمزة (`2/9/2011`) وعيد ميلاد ميمي (`23/6/2011`) ولو الاتنين صح يدخل.
- تقدر تغيّر أي كلمة سر أو تاريخ من أول ملف `app.js` (فوق فيه `PASSWORDS` و `BIRTHDAYS`).

---

## ⚠️ ملحوظة صغيرة عن الخصوصية

كلمة السر بتتحقق في المتصفح (Client-side)، وقاعدة البيانات مفتوحة القراءة. معناها إن أي حد يعرف رابط الموقع أو مفاتيح Firebase **نظرياً** يقدر يقرا الرسائل. دي الطريقة الوحيدة اللي تشتغل **مجاناً وللأبد بدون حساب/فلوس** على موقع ثابت.

لو حابب لاحقاً خصوصية أقوى (لوجين حقيقي لكل واحد)، نقدر نضيفها خطوة إضافية. بس كبداية دي تشتغل تماماً بينك وبينها. 💞
