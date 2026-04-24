# ☕ Cafe Density Map - Khon Kaen

**Cafe Density Map** เป็นแอปพลิเคชันเว็บแผนที่แบบโต้ตอบ (Interactive Web Map) ที่พัฒนาขึ้นเพื่อแสดงความหนาแน่นและข้อมูลของร้านคาเฟ่ในพื้นที่จังหวัดขอนแก่น ผู้ใช้งานสามารถค้นหา, คัดกรองร้านค้า, สลับมุมมองแผนที่ความร้อน (Heatmap), และเขียนรีวิวร้านที่ชื่นชอบได้ มาพร้อมกับดีไซน์ User Interface แบบ **Glassmorphism** ที่ให้ความรู้สึกหรูหรา ทันสมัย และลื่นไหล

---

## ✨ Features (จุดเด่นของระบบ)
- 🗺️ **Interactive Map & Heatmap:** ปักหมุดร้านคาเฟ่ทั้งหมดบนแผนที่ และสามารถสลับเป็นโหมด Heatmap เพื่อดูพื้นที่ที่มีร้านคาเฟ่กระจุกตัวอยู่เยอะที่สุดได้
- 🔍 **Smart Search & Filter:** ค้นหาร้านคาเฟ่ด้วยชื่อ หรือใช้ตัวกรองเพื่อหักลบร้านค้าตาม "คะแนนดาวขั้นต่ำ", "จำนวนรีวิวขั้นต่ำ" หรือ "เปิดอยู่ตอนนี้" (Zero-latency Local Filtering)
- 📲 **Modern UI (Glassmorphism):** หน้าต่างค้นหา, แถบข้อมูลร้าน (Sidebar), และปุ่มควบคุมบนแผนที่ถูกออกแบบด้วยกระจกฝ้า (Frosted Glass) สไตล์ Google Maps
- 📍 **Geolocation:** ปุ่ม GPS ช่วยค้นหาและปักพิกัดตำแหน่งปัจจุบันของผู้ใช้งานทันที
- 📝 **Review & Analytics:** ผู้ใช้สามารถส่งดาวและคำรีวิวได้ โดยระบบจะทำการเก็บประวัติการค้นหา (Log Search) และการคลิกดูร้าน (Log Click) ของผู้ใช้ลงฐานข้อมูลเพื่อนำไปวิเคราะห์ต่อ

---

## 🛠️ Technology Stack
โปรเจคนี้ถูกสร้างขึ้นบนโครงสร้างแบบ Full-Stack เพื่อความเสถียรและยืดหยุ่น:
### Frontend (หน้าเว็บ)
*   **HTML / CSS / JavaScript (Vanilla):** โครงสร้างหลักของหน้าเว็บและ UI
*   **Leaflet.js:** ไลบรารีสำหรับจัดการแผนที่ (Interactive Map)
*   **Leaflet.heat:** ปลั๊กอินเสริมสำหรับเรนเดอร์ชั้นสี Heatmap
*   **Bootstrap 5:** โครงสร้าง CSS เบื้องต้นสำหรับจัด Layout
*   **Google Fonts (Prompt):** รูปแบบอักษรที่สะอาดและรองรับภาษาไทยได้ดีเยี่ยม

### Backend (เซิร์ฟเวอร์)
*   **Node.js & Express.js:** ทำหน้าที่เป็น REST API Server สำหรับส่งข้อมูลร้านคาเฟ่และรับข้อมูลรีวิว
*   **Axios:** ใช้สำหรับยิง Request ติดต่อไปยัง API ภายนอก
*   **CORS & Dotenv:** จัดการสิทธิการเข้าถึงข้ามโดเมน และระบบซ่อน Environment Variables

### Database & External Services
*   **PostgreSQL (pg):** ฐานข้อมูลแบบ Relational สำหรับเก็บข้อมูลพิกัด รูปภาพ รีวิว และ Analytics
*   **Google Places API:** ใช้ในช่วงเตรียมข้อมูล (Scraping) เพื่อดึงพิกัดที่แม่นยำของคาเฟ่ทั้งหมดในขอนแก่น

---

## 🚀 How to Run (วิธีรันโปรเจค)

### 1. Requirements (สิ่งที่ต้องมี)
- [Node.js](https://nodejs.org/) (เวอร์ชัน 14 ขึ้นไป)
- [PostgreSQL](https://www.postgresql.org/) (สำหรับการเชื่อมต่อฐานข้อมูล)

### 2. Installation (การติดตั้ง)
โคลนโปรเจคนี้ลงมาที่เครื่องของคุณ และทำการติดตั้ง Dependencies ที่จำเป็น:
```bash
git clone https://github.com/Aliez2y/cafe-density-map-kkn.git
cd cafe-density-map-kkn
npm install
```

### 3. Environment Setup (ตั้งค่าตัวแปรระบบ)
สร้างไฟล์ชื่อ `api.env` ไว้ในโฟลเดอร์เดียวกับโปรเจค และกรอกข้อมูลต่อไปนี้:
```env
DATABASE_URL=postgres://[user]:[password]@[host]:[port]/[database]
GOOGLE_PLACES_API_KEY=YOUR_GOOGLE_PLACES_API_KEY
```
*(หมายเหตุ: นำข้อมูลของคุณใส่แทนในช่องว่าง)*

### 4. Start the Server (เริ่มทำงาน)
รันคำสั่งด้านล่างเพื่อเปิดการใช้งาน Backend และ Frontend:
```bash
node webserver.js
```
จากนั้นเปิดเบราว์เซอร์ไปที่: **http://localhost:3000** 🚀

---

## 📂 Project Structure
```text
cafe-density-map-kkn/
│
├── index.html          # โครงสร้างหน้าแผนที่และ UI
├── style.css           # สไตล์ดีไซน์ (Glassmorphism & Layout)
├── webserver.js        # โค้ด Backend และ REST API Endpoints
├── api.env             # ไฟล์เก็บรหัสผ่าน (ไม่ได้อัปขึ้น GitHub)
├── package.json        # รายการ Dependencies
├── README.md           # เอกสารอธิบายโปรเจคนี้
└── image/              # เก็บรูปภาพที่ใช้บนแผนที่ (หมุด, GPS)
```
