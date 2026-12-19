# วิธีเชื่อมต่อ Google Sheets แบบเรียลไทม์ (`สำรองรายชื่อ` ↔ `สตาฟงานComcamp`)

> **หลักการ:** ไม่แก้ไขไฟล์ **`สตาฟงานComcamp`** เด็ดขาด (`** ห้ามแก้ไขเพิ่มตารางใดๆ **`) ให้ **`สำรองรายชื่อ`** ดึงข้อมูลแบบเรียลไทม์ด้วย `IMPORTRANGE` และเก็บชื่อเล่นในแท็บ `WebDB_Staff` เพื่อไม่ให้ทับข้อมูลต้นฉบับ

## ขั้นตอนที่ 1 — ผูกสูตรเรียลไทม์ใน `สำรองรายชื่อ`
1. เปิดชีต [สำรองรายชื่อ](https://docs.google.com/spreadsheets/d/1-2urxOVc8cmqx1xmbFyXKDS6PuL9nw4af94UEhnY3Mg/edit?gid=0#gid=0)
2. ลบข้อมูลเก่าในแท็บ `ชีต1` ให้ว่าง แล้ววางสูตรนี้ในช่อง **`A1`**:
   ```excel
   =IMPORTRANGE("1yIXWLoIy_5EwNcF-A3NyvSzFnGt34wZkm17lZfsQBVU", "ชีต1!B8:N80")
   ```
3. กด Enter แล้วคลิก **อนุญาตการเข้าถึง (Allow access)** 1 ครั้ง — จากนี้เมื่อมีคนเพิ่ม/แก้ชื่อใน [สตาฟงานComcamp](https://docs.google.com/spreadsheets/d/1yIXWLoIy_5EwNcF-A3NyvSzFnGt34wZkm17lZfsQBVU/edit?gid=0#gid=0) ชีต `สำรองรายชื่อ` จะอัปเดตตามทันที

## ขั้นตอนที่ 2 — ติดตั้ง Apps Script Web App ใน `สำรองรายชื่อ`
1. ในชีต `สำรองรายชื่อ` กดเมนู **ส่วนขยาย (Extensions) → Apps Script**
2. ลบโค้ดเดิมออกทั้งหมด แล้วคัดลอกโค้ดจากไฟล์ `google-apps-script/Code.gs` ไปวาง แล้วกด **บันทึก**
3. กด **การทำให้ใช้งานได้ (Deploy) → รายการใหม่ (New deployment)**
   - ประเภท: **เว็บแอป (Web app)**
   - ดำเนินการในฐานะ (Execute as): **ฉัน (Me)**
   - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): **ทุกคน (Anyone)**
4. กด **ทำให้ใช้งานได้** แล้วคัดลอก **Web App URL** (`https://script.google.com/macros/s/.../exec`)

## ขั้นตอนที่ 3 — นำ URL ไปใส่ในเว็บ React
- สร้างไฟล์ `.env` ใน `D:\Staff-CustomName\.env` (ดูตัวอย่างใน `.env.example`) แล้วใส่:
  ```env
  VITE_APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXX/exec
  ```
- หรือกดปุ่ม **แอดมิน** มุมขวาบนของเว็บ แล้ววาง URL ลงช่องตั้งค่าได้ทันที
- รหัสผ่านแอดมินเริ่มต้นสำหรับ **เปิด/ปิดระบบแก้ไขชื่อเล่น**: `comcamp25` (แก้ได้ในแท็บ `WebDB_Config` ของชีต `สำรองรายชื่อ`)
