# 🛠️ Discord Bot Setup Guide

## Required Bot Permissions

### 1. Discord Developer Portal Settings:
- Go to https://discord.com/developers/applications
- Select your bot application
- Go to **Bot** tab
- Enable Privileged Gateway Intents:
  - ☑️ **Server Members Intent**
  - ☑️ **Message Content Intent**

### 2. Bot Permissions (OAuth2 > URL Generator):
#### Scopes:
- ☑️ **bot**

#### Bot Permissions:
- ☑️ **View Channels**
- ☑️ **Send Messages**
- ☑️ **Read Message History** 
- ☑️ **Connect** (for voice channels)
- ☑️ **Embed Links**
- ☑️ **Use Slash Commands**

### 3. Re-invite Bot:
Use the generated URL to invite bot with correct permissions

## Alternative: Server-side Permission Fix

### In Discord Server Settings:
1. Go to **Server Settings > Roles**
2. Find your bot's role
3. Enable these permissions:
   - ☑️ **View Channels**
   - ☑️ **Send Messages**
   - ☑️ **Read Message History**
   - ☑️ **Embed Links**
   - ☑️ **Connect**

### Quick Fix:
- Give bot role **Administrator** permission (easiest solution)

## Test Commands After Setup:
- `!help` - Show all commands
- `!checkin` - Check attendance in current voice channel
- `!notinvoice <channel_id>` - Check specific voice channel

## Common Issues:
- **Missing Permissions (50013)**: Bot lacks server permissions
- **Unknown Channel (10003)**: Invalid channel ID
- **Commands not responding**: Message Content Intent not enabled