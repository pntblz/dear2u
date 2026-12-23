# dear2u – เว็บทำการ์ดปีใหม่

ทำการ์ดพับ แล้วส่งต่อด้วยรหัส 6 ตัวหรือลิงก์ที่ตั้งชื่อเอง

- **เว็บ** อยู่บน Vercel: หน้าเว็บใน `public/` และฟังก์ชันใน `api/`
- **การ์ด** เก็บใน Cloudflare D1 โดยมี Worker เล็กๆ ชื่อ `dear2u-data` (`src/data.js`) เป็นตัวรับส่งข้อมูล รับเฉพาะคำขอจากเว็บนี้

## ลองในเครื่อง

    npm install
    npm run dev      # http://localhost:8787
    npm test

บน Windows ถ้า `npm run dev` ขึ้น `internal error` ให้ย้ายโปรเจกต์ไปโฟลเดอร์ที่ path สั้นลง

## ขึ้นเว็บจริง

เว็บขึ้นเองทุกครั้งที่ push เข้า `main` ส่วนที่เก็บการ์ดอัปเดตด้วย `npm run deploy:data`

ค่าที่ต้องตั้งใน Vercel (Settings → Environment Variables) มีค่าเดียวคือ `CARD_API` ที่อยู่ของ Worker

ไม่มีกุญแจให้เก็บ Worker เช็กบัตรยืนยันตัวตนที่ Vercel ออกให้เว็บเอง (`src/identity.js`) ถ้าย้ายทีมหรือเปลี่ยนชื่อโปรเจกต์ใน Vercel ให้แก้ `SITE_TEAM` กับ `SITE_PROJECT` ใน `wrangler.jsonc` แล้วรัน `npm run deploy:data`

## แก้ตรงไหน

- `public/js/design.js` ชุดสี ชื่อลาย ชื่อภาพ คำบนปก ชื่อกรอบด้านใน และความยาวข้อความ
- `public/js/card.js` ลายพื้นหลัง กรอบบนปก กรอบด้านใน ตัวหนังสือบนปก และการหมุนการ์ด
- `public/js/sky.js` ประกายและพลุรอบการ์ด
- `tools/build-art.js` ภาพในกรอบ แก้แล้วรัน `npm run art`
- `public/index.html` ข้อความหน้าหลัก คำถาม และช่องทางติดต่อ
- `public/js/when.js` ข้อความนับถอยหลังปีใหม่
- `public/js/make.js` คำอวยพรสำเร็จรูป
- `src/site.js` หน้าเปิดการ์ดและตัวอย่างลิงก์ ส่วน `src/data.js` สร้างรหัสและบันทึกการ์ด
