# วิธีหา CLIENT_ID สำหรับ Discord Bot

## CLIENT_ID คือ Application ID ของ Discord Bot

### ขั้นตอนการหา CLIENT_ID:

1. **ไปที่ Discord Developer Portal:**
   - เปิด https://discord.com/developers/applications
   - Login ด้วยบัญชี Discord

2. **เลือก Application:**
   - คลิกที่ bot application ที่ต้องการ
   - หรือสร้างใหม่ถ้ายังไม่มี (คลิก "New Application")

3. **Copy Application ID:**
   - ในหน้า "General Information"
   - หา "Application ID" ด้านบน
   - คลิก "Copy" เพื่อคัดลอก

4. **นำไปใส่ในไฟล์ .env:**
   ```
   CLIENT_ID=1234567890123456789
   ```

### หมายเหตุ:
- CLIENT_ID และ Application ID คือสิ่งเดียวกัน
- รหัสนี้จะเป็นตัวเลขยาวประมาณ 18-19 หลัก
- ใช้สำหรับระบุ bot application ของคุณ