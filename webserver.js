require("dotenv").config({ path: "./api.env" }); // โหลดไฟล์ api.env

const express = require("express");
const { Pool } = require("pg");
const axios = require("axios");
const cors = require("cors");

const app = express();
const port = process.env.PORT || 3000;
app.set('trust proxy', true); // ช่วยดึง IP ได้ถูกต้องเวลาย้ายขึ้นโปรดักชัน
app.use(cors());
app.use(express.json());

// ให้ Express เสิร์ฟไฟล์ static (HTML, CSS, รูปภาพ) ในโฟลเดอร์นี้
app.use(express.static(__dirname));

// เชื่อมต่อฐานข้อมูล PostgreSQL
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

pool.connect()
    .then(() => console.log("\u2705 Database connected successfully"))
    .catch((err) => console.error("\u274c Database connection error:", err));

// ฟังก์ชันบันทึกข้อมูลคาเฟ่ลงฐานข้อมูล
async function saveCafesToDB(cafes) {
    try {
        for (const cafe of cafes) {
            // ดึงข้อมูลเวลาเปิด-ปิด
            const openingHours = await fetchOpeningHoursFromDetails(cafe.place_id);

            await pool.query(
                `INSERT INTO CAFES (place_id, name, address, latitude, longitude, rating, total_reviews, photo_url, opening_hours)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                 ON CONFLICT (place_id) DO UPDATE SET
                 name = EXCLUDED.name,
                 address = EXCLUDED.address,
                 latitude = EXCLUDED.latitude,
                 longitude = EXCLUDED.longitude,
                 rating = EXCLUDED.rating,
                 total_reviews = EXCLUDED.total_reviews,
                 photo_url = EXCLUDED.photo_url,
                 opening_hours = EXCLUDED.opening_hours`,
            [
                cafe.place_id,
                cafe.name,
                cafe.vicinity || cafe.formatted_address,
                cafe.geometry.location.lat,
                cafe.geometry.location.lng,
                cafe.rating || null,
                cafe.user_ratings_total || 0,
                cafe.photos
                    ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${cafe.photos[0].photo_reference}&key=${process.env.GOOGLE_PLACES_API_KEY}`
                    : null,
                openingHours || null,
                ]
            );
        }
        console.log("✅ บันทึกข้อมูลคาเฟ่เรียบร้อย!");
    } catch (error) {
        console.error("❌ Error บันทึกข้อมูลคาเฟ่:", error);
    }
    async function fetchOpeningHoursFromDetails(place_id) {
        try {
            const details = await fetchCafeDetails(place_id);
            return details.opening_hours ? JSON.stringify(details.opening_hours) : null;
        } catch (error) {
            console.error(`❌ Error ดึง opening hours สำหรับ place_id: ${place_id}`, error);
            return null;
        }
    }
}

// ดึงข้อมูลร้านคาเฟ่ในอำเภอเมืองขอนแก่น
async function fetchCafesInKhonKaen() {
    try {
        const response = await axios.get("https://maps.googleapis.com/maps/api/place/textsearch/json", {
            params: {
                query: "คาเฟ่ ในอำเภอเมืองขอนแก่น",
                key: process.env.GOOGLE_PLACES_API_KEY,
            },
        });

        return response.data.results || [];
    } catch (error) {
        console.error("❌ Error ในการค้นหาร้านคาเฟ่ในขอนแก่น:", error);
        return [];
    }
}

async function fetchCafeDetails(place_id) {
    try {
        const response = await axios.get("https://maps.googleapis.com/maps/api/place/details/json", {
            params: {
                place_id: place_id,
                fields: "name,formatted_address,geometry,photo,rating,user_ratings_total,opening_hours,current_opening_hours",
                key: process.env.GOOGLE_PLACES_API_KEY,
            },
        });

        return response.data.result || {};
    } catch (error) {
        console.error(`❌ Error ดึงข้อมูลร้านคาเฟ่ place_id: ${place_id}`, error);
        return {};
    }
}

app.get("/update-cafes-khonkaen", async (req, res) => {
    try {
        const cafes = await fetchCafesInKhonKaen();
        await saveCafesToDB(cafes);

        res.json({ message: "✅ อัปเดตร้านคาเฟ่ในอำเภอเมืองขอนแก่นเสร็จเรียบร้อย!" });
    } catch (error) {
        console.error("❌ Error ในการอัปเดตร้านคาเฟ่:", error);
        res.status(500).send("เกิดข้อผิดพลาดในการอัปเดตร้านคาเฟ่");
    }
});

// Endpoint ดึงข้อมูลคาเฟ่จากฐานข้อมูล
app.get("/cafes", async (req, res) => {
    try {
        const { openNow } = req.query;

        let result = await pool.query("SELECT * FROM cafes");
        let cafes = result.rows;

        if (openNow === "true") {
            const now = new Date();
            const dayIndex = now.getDay(); // วันปัจจุบัน (0 = อาทิตย์, 1 = จันทร์, ...)
            const currentTime = now.getHours() * 100 + now.getMinutes(); // เวลาในรูปแบบ HHMM

            cafes = cafes.filter(cafe => {
                if (!cafe.opening_hours) return false;

                try {
                    const openingHours = JSON.parse(cafe.opening_hours); // แปลง JSON string เป็น object

                    if (!openingHours.periods) return false;

                    const todayHours = openingHours.periods.find(period => period.open.day === dayIndex);
                    if (!todayHours) return false;

                    const openTime = parseInt(todayHours.open.time, 10);
                    const closeTime = todayHours.close ? parseInt(todayHours.close.time, 10) : 2359; // ปิดเที่ยงคืนถ้าไม่มีข้อมูล

                    return currentTime >= openTime && currentTime < closeTime;
                } catch (error) {
                    console.error("❌ Error parsing opening_hours:", error);
                    return false;
                }
            });
        }

        res.json(cafes);
    } catch (error) {
        console.error("❌ Error fetching cafes:", error);
        res.status(500).send("เกิดข้อผิดพลาดในการดึงข้อมูลจากฐานข้อมูล");
    }
});

// 📌 Endpoint: บันทึกข้อมูลการค้นหา
app.post('/api/log-search', (req, res) => {
    const user_ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;
    const { search_query, search_longitude, search_latitude, timestamp } = req.body;

    console.log("🔍 ข้อมูลที่ได้รับจาก Frontend [log-search]:", { ...req.body, user_ip }); // Debug log

    if (!user_ip || !search_query || !search_longitude || !search_latitude || !timestamp) {
        console.error("❌ ข้อมูลไม่ครบ [log-search]:", { user_ip, search_query, search_longitude, search_latitude, timestamp });
        return res.status(400).json({ error: 'Missing data' });
    }

    const query = `
    INSERT INTO user_search_history (user_ip, search_query, search_longitude, search_latitude, timestamp) 
    VALUES ($1, $2, $3, $4, $5) RETURNING *;
`;
    pool.query(query, [user_ip, search_query, search_longitude, search_latitude, timestamp], (err, result) => {
        if (err) {
            console.error("⚠️ เกิดข้อผิดพลาดขณะ INSERT [log-search]:", err);
            return res.status(500).json({ error: 'Database error' });
        }

        console.log("✅ บันทึกสำเร็จ [log-search]:", result.rows[0]);
        res.json({ success: true, data: result.rows[0] });
    });
});

// 📌 Endpoint: บันทึกข้อมูลการคลิก
app.post('/api/log-click', (req, res) => {
    const user_ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;
    const { cafe_id, timestamp } = req.body;

    console.log("🔍 รับข้อมูลจาก Frontend [log-click]:", { ...req.body, user_ip });

    if (!user_ip || !cafe_id || !timestamp) {
        console.error("❌ ข้อมูลไม่ครบ [log-click]:", { user_ip, cafe_id, timestamp });
        return res.status(400).json({ error: 'Missing data' });
    }

    const query = `
        INSERT INTO user_interaction_history (user_ip, clicked_place_id, click_timestamp) 
        VALUES ($1, $2, $3) RETURNING *;
    `;

    pool.query(query, [user_ip, cafe_id, timestamp], (err, result) => {
        if (err) {
            console.error("⚠️ เกิดข้อผิดพลาดขณะ INSERT [log-click]:", err);
            return res.status(500).json({ error: 'Database error' });
        }

        console.log("✅ บันทึกสำเร็จ [log-click]:", result.rows[0]);
        res.json({ success: true, data: result.rows[0] });
    });
});

// 📌 Endpoint: บันทึกรีวิว
app.post('/api/log-review', (req, res) => {
    const user_ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;
    const { place_id, user_rating, user_review, review_timestamp } = req.body;

    console.log("🔍 รับข้อมูลจาก Frontend [log-review]:", { ...req.body, user_ip });

    if (!user_ip || !place_id || !user_rating || !user_review || !review_timestamp) {
        console.error("❌ ข้อมูลไม่ครบ [log-review]:", { user_ip, place_id, user_rating, user_review, review_timestamp });
        return res.status(400).json({ error: 'Missing data' });
    }

    const query = `
        INSERT INTO user_reviews (user_ip, place_id, user_rating, user_review, review_timestamp) 
        VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;

    pool.query(query, [user_ip, place_id, user_rating, user_review, review_timestamp], (err, result) => {
        if (err) {
            console.error("⚠️ เกิดข้อผิดพลาดขณะ INSERT [log-review]:", err);
            return res.status(500).json({ error: 'Database error' });
        }

        console.log("✅ บันทึกสำเร็จ [log-review]:", result.rows[0]);
        res.json({ success: true, data: result.rows[0] });
    });
});

// ปิดการเชื่อมต่อเมื่อเซิร์ฟเวอร์หยุดทำงาน
let isPoolClosed = false; // ตัวแปรเช็คว่าปิด pool แล้วหรือยัง

process.on("SIGINT", async () => {
    if (!isPoolClosed) {
        isPoolClosed = true; // ตั้งค่าเป็นปิดแล้ว
        await pool.end();
        console.log("🔻 Database connection closed");
    }
    process.exit();
});

// เริ่มต้นเซิร์ฟเวอร์
app.listen(port, () => {
    console.log(`🚀 Server running at http://localhost:${port}`);
});
