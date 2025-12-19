# Discord Voice Channel API

Discord.js bot พร้อม REST API สำหรับดูรายชื่อสมาชิกใน voice channels

## การติดตั้ง

1. Clone โปรเจกต์และติดตั้ง dependencies:
```bash
npm install
```

2. สร้าง Discord Bot:
   - ไปที่ [Discord Developer Portal](https://discord.com/developers/applications)
   - สร้าง New Application
   - ไปที่ Bot tab และสร้าง bot
   - Copy Token

3. เพิ่ม Bot ไปยัง Server:
   - ไปที่ OAuth2 > URL Generator
   - เลือก Scopes: `bot`
   - เลือก Bot Permissions: `View Channels`, `Connect`, `Read Message History`
   - Copy URL และเพิ่ม bot ไปยัง server

4. ตั้งค่า Environment Variables:
   - แก้ไขไฟล์ `.env`
   - ใส่ `DISCORD_TOKEN` ที่ได้จาก Discord Developer Portal
   - ใส่ `CLIENT_ID` และ `GUILD_ID` ตามต้องการ

## การใช้งาน

### เริ่มต้น Bot และ API Server:
```bash
npm start
```

### API Endpoints:

#### 1. ตรวจสอบสถานะ Bot
```
GET /api/status
```

**Response:**
```json
{
  "success": true,
  "bot": {
    "ready": true,
    "user": {
      "id": "123456789",
      "username": "MyBot",
      "tag": "MyBot#1234"
    },
    "guilds": 1,
    "uptime": 3600
  }
}
```

#### 2. ดูรายชื่อ Voice Channels ทั้งหมดใน Server
```
GET /api/voice-channels/{GUILD_ID}
```

**Response:**
```json
{
  "success": true,
  "guild": {
    "id": "123456789",
    "name": "My Server"
  },
  "voiceChannels": [
    {
      "id": "987654321",
      "name": "General Voice",
      "memberCount": 2,
      "members": [
        {
          "id": "111111111",
          "username": "user1",
          "displayName": "User One",
          "avatar": "https://cdn.discordapp.com/avatars/...",
          "muted": false,
          "deafened": false,
          "selfMuted": false,
          "selfDeafened": false,
          "streaming": false,
          "videoEnabled": false
        }
      ]
    }
  ],
  "totalMembers": 2
}
```

#### 3. ดูรายชื่อสมาชิกใน Voice Channel เฉพาะ
```
GET /api/voice-channels/{GUILD_ID}/{CHANNEL_ID}/members
```

**Response:**
```json
{
  "success": true,
  "channel": {
    "id": "987654321",
    "name": "General Voice",
    "type": "voice"
  },
  "memberCount": 2,
  "members": [
    {
      "id": "111111111",
      "username": "user1",
      "displayName": "User One",
      "discriminator": "0001",
      "avatar": "https://cdn.discordapp.com/avatars/...",
      "joinedAt": "2025-10-31T...",
      "muted": false,
      "deafened": false,
      "selfMuted": false,
      "selfDeafened": false,
      "streaming": false,
      "videoEnabled": false
    }
  ]
}
```

## การหา Guild ID และ Channel ID

### หา Guild ID:
1. เปิด Discord Desktop/Web
2. เปิด Developer Mode ใน User Settings > Advanced
3. คลิกขวาที่ server name และเลือก "Copy Server ID"

### หา Channel ID:
1. คลิกขวาที่ voice channel
2. เลือก "Copy Channel ID"

## ตัวอย่างการใช้งาน

```javascript
// ดูสถานะ bot
fetch('http://localhost:3000/api/status')
  .then(res => res.json())
  .then(data => console.log(data));

// ดูรายชื่อคนใน voice channel
fetch('http://localhost:3000/api/voice-channels/123456789/987654321/members')
  .then(res => res.json())
  .then(data => {
    console.log(`Found ${data.memberCount} members in ${data.channel.name}`);
    data.members.forEach(member => {
      console.log(`- ${member.displayName} (${member.username})`);
    });
  });
```

## Bot Permissions ที่จำเป็น

- `View Channels` - เพื่อดู channels
- `Connect` - เพื่อเข้าถึงข้อมูล voice channels
- `Read Message History` - สำหรับข้อมูลทั่วไป

## หมายเหตุ

- Bot จะต้องอยู่ในเซิร์ฟเวอร์เดียวกันกับ voice channel ที่ต้องการดูข้อมูล
- API จะคืนค่าเฉพาะสมาชิกที่อยู่ใน voice channel ณ เวลาที่เรียก API
- ข้อมูลจะอัพเดทแบบ real-time ตามสถานะปัจจุบันของ Discord# discordcheckin
