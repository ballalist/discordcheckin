const { Client, GatewayIntentBits } = require('discord.js');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Discord Client setup
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

// Express server setup
const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Function to get members not in voice channel
async function getMembersNotInVoice(guild, channelId) {
    const ignoredMembers = ['n8nnotify', 'ClickUp', 'theporing', 'Notion', 'Voice Recorder', 'poramed tkk'];
    
    try {
        // Get the voice channel
        const channel = guild.channels.cache.get(channelId);
        if (!channel || channel.type !== 2) {
            return { error: 'Voice channel not found or invalid' };
        }

        // Fetch all guild members
        await guild.members.fetch();
        
        // Get members in the voice channel
        const membersInVoice = channel.members.map(member => member.displayName);
        
        // Get all members (excluding ignored)
        const allMembers = guild.members.cache
            .filter(member => 
                !ignoredMembers.includes(member.username) && 
                !ignoredMembers.includes(member.displayName) &&
                !member.user.bot
            )
            .map(member => member.displayName);
        
        // Get members who are NOT in voice channel
        const notInVoice = allMembers.filter(displayName => 
            !membersInVoice.includes(displayName)
        );

        return {
            channel: channel.name,
            membersInVoice,
            notInVoice,
            totalMembers: allMembers.length,
            presentCount: membersInVoice.length,
            absentCount: notInVoice.length
        };
    } catch (error) {
        return { error: error.message };
    }
}

// Discord bot ready event
client.once('ready', () => {
    console.log(`✅ Discord Bot is ready! Logged in as ${client.user.tag}`);
});

// Cooldown management
const cooldowns = new Map();
const COOLDOWN_TIME = 5000; // 5 seconds

// Discord message command handler
client.on('messageCreate', async (message) => {
    // Ignore bot messages
    if (message.author.bot) return;

    // Check if bot has permission to send messages in this channel
    if (!message.channel.permissionsFor(message.guild.members.me).has('SendMessages')) {
        console.log(`Missing permission to send messages in channel: ${message.channel.name}`);
        return;
    }

    // Cooldown check for !checkin command
    if (message.content === '!checkin') {
        const now = Date.now();
        const cooldownKey = `${message.author.id}-checkin`;
        
        if (cooldowns.has(cooldownKey)) {
            const expirationTime = cooldowns.get(cooldownKey) + COOLDOWN_TIME;
            
            if (now < expirationTime) {
                const timeLeft = (expirationTime - now) / 1000;
                return message.channel.send(`⏱️ **กรุณารอ ${timeLeft.toFixed(1)} วินาที ก่อนใช้คำสั่ง !checkin อีกครั้ง**`).catch(console.error);
            }
        }
        
        cooldowns.set(cooldownKey, now);
        setTimeout(() => cooldowns.delete(cooldownKey), COOLDOWN_TIME);
    }

    // Command: !notinvoice <channel_id>
    if (message.content.startsWith('!notinvoice')) {
        const args = message.content.split(' ');
        
        if (args.length < 2) {
            return message.channel.send('❌ **การใช้งาน:** `!notinvoice <channel_id>`\n📝 **ตัวอย่าง:** `!notinvoice 1286209765629755405`');
        }

        const channelId = args[1];
        const result = await getMembersNotInVoice(message.guild, channelId);

        if (result.error) {
            return message.channel.send(`❌ **เกิดข้อผิดพลาด:** ${result.error}`);
        }

        const embed = {
            color: 0xFF6B6B,
            title: '🎯 รายงานการเข้าร่วม Voice Channel',
            description: `**ห้อง:** ${result.channel}`,
            fields: [
                {
                    name: '✅ คนที่มาแล้ว',
                    value: result.membersInVoice.length > 0 ? result.membersInVoice.join('\n') : 'ไม่มี',
                    inline: true
                },
                {
                    name: '❌ คนที่ยังไม่มา',
                    value: result.notInVoice.length > 0 ? result.notInVoice.join('\n') : 'ทุกคนมาครบแล้ว! 🎉',
                    inline: true
                },
                {
                    name: '📊 สถิติ',
                    value: `👥 ทั้งหมด: ${result.totalMembers}\n✅ มาแล้ว: ${result.presentCount}\n❌ ยังไม่มา: ${result.absentCount}`,
                    inline: false
                }
            ],
            timestamp: new Date().toISOString(),
            footer: {
                text: 'Voice Channel Attendance Tracker'
            }
        };

        message.channel.send({ embeds: [embed] }).catch(err => {
            console.error('Error sending notinvoice message:', err.message);
        });
    }

    // Command: !checkin
    if (message.content === '!checkin') {
        console.log('!checkin command received');
        
        // Try to find user's current voice channel
        const member = message.member;
        if (!member.voice.channel) {
            console.log('User not in voice channel');
            return message.channel.send('❌ **คุณต้องอยู่ใน voice channel ก่อนใช้คำสั่งนี้**');
        }

        console.log(`User in voice channel: ${member.voice.channel.name}`);

        try {
            const result = await getMembersNotInVoice(message.guild, member.voice.channel.id);
            
            if (result.error) {
                console.log('Error from getMembersNotInVoice:', result.error);
                return message.channel.send(`❌ **เกิดข้อผิดพลาด:** ${result.error}`);
            }

            console.log('Result:', result);

            // Use the notInVoice array from result and separate by MIS/Dev
            const misList = [];
            const devList = [];

            console.log('Starting to categorize members...');
            console.log('Total members to check:', result.notInVoice.length);

            for (const displayName of result.notInVoice) {
                console.log(`Processing: ${displayName}`);
                
                // Check if display name contains MIS
                if (displayName.includes('MIS-') || displayName.includes('mis-')) {
                    console.log('  -> MIS member');
                    misList.push(displayName);
                } else {
                    console.log('  -> Dev member');
                    devList.push(displayName);
                }
            }

            console.log(`Final counts - MIS: ${misList.length}, Dev: ${devList.length}`);

            // Build fields for embed
            const fields = [];
            
            if (misList.length > 0) {
                fields.push({
                    name: '👔 MIS ที่ยังไม่มา',
                    value: misList.join('\n'),
                    inline: true
                });
            }
            
            if (devList.length > 0) {
                fields.push({
                    name: '💻 Developer ที่ยังไม่มา',
                    value: devList.join('\n'),
                    inline: true
                });
            }

            if (misList.length === 0 && devList.length === 0) {
                fields.push({
                    name: '🎉 ทุกคนมาครบแล้ว!',
                    value: 'ไม่มีคนขาด',
                    inline: false
                });
            }

            fields.push({
                name: '📊 สถิติ',
                value: `👥 ทั้งหมด: ${result.totalMembers}\n✅ มาแล้ว: ${result.presentCount}\n❌ MIS ยังไม่มา: ${misList.length}\n❌ Dev ยังไม่มา: ${devList.length}`,
                inline: false
            });

            const embed = {
                color: 0x4ECDC4,
                title: '🎯 เช็คชื่อ Voice Channel',
                description: `**ห้องปัจจุบัน:** ${result.channel}`,
                fields: fields,
                timestamp: new Date().toISOString(),
                footer: {
                    text: 'Voice Channel Attendance Tracker'
                }
            };

            console.log('Sending embed with', fields.length, 'fields...');
            
            try {
                await message.channel.send({ embeds: [embed] });
                console.log('Embed sent successfully!');
            } catch (sendErr) {
                console.error('Error sending embed:', sendErr);
                // If rate limited, inform user
                if (sendErr.code === 50013) {
                    console.log('Missing permissions to send embed');
                } else if (sendErr.httpStatus === 429) {
                    console.log('Rate limited by Discord');
                    // Don't try to send another message as we're rate limited
                } else {
                    // Try sending a simple text message instead
                    message.channel.send(`❌ **ไม่สามารถส่ง embed ได้:** ${sendErr.message}`).catch(console.error);
                }
            }
            
        } catch (err) {
            console.error('Error in !checkin command:', err);
            // Only try to send error message if it's not a rate limit error
            if (err.httpStatus !== 429) {
                message.channel.send(`❌ **เกิดข้อผิดพลาด:** ${err.message}`).catch(console.error);
            }
        }
    }

    // Command: !help
    if (message.content === '!help') {
        const helpEmbed = {
            color: 0x45B7D1,
            title: '📚 คำสั่งที่ใช้ได้',
            description: 'รายการคำสั่งสำหรับ Bot',
            fields: [
                {
                    name: '!checkin',
                    value: 'เช็คชื่อใน voice channel ที่คุณอยู่ตอนนี้',
                    inline: false
                },
                {
                    name: '!notinvoice <channel_id>',
                    value: 'เช็คชื่อใน voice channel ที่ระบุ ID\n**ตัวอย่าง:** `!notinvoice 1286209765629755405`',
                    inline: false
                },
                {
                    name: '!beforeprod',
                    value: 'แสดง Checklist ก่อน Deploy Production',
                    inline: false
                },
                {
                    name: '!help',
                    value: 'แสดงคำสั่งทั้งหมด',
                    inline: false
                }
            ],
            footer: {
                text: 'Discord Bot Helper'
            }
        };
        
        message.channel.send({ embeds: [helpEmbed] }).catch(err => {
            console.error('Error sending help message:', err.message);
        });
    }

    // Command: !checkpermissions (debug command)
    if (message.content === '!checkpermissions' || message.content === '!perms') {
        const botMember = message.guild.members.me;
        const permissions = message.channel.permissionsFor(botMember);
        
        const permList = [
            'ViewChannel',
            'SendMessages',
            'EmbedLinks',
            'ReadMessageHistory',
            'Connect',
            'Speak'
        ];

        const hasPerms = permList.map(perm => {
            const has = permissions.has(perm);
            return `${has ? '✅' : '❌'} ${perm}`;
        }).join('\n');

        message.channel.send(`**🔐 Bot Permissions ในช่องนี้:**\n${hasPerms}`).catch(err => {
            console.error('Cannot send message - Missing SendMessages permission');
        });
    }

    // Command: !beforeprod
    if (message.content === '!beforeprod') {
        console.log('!beforeprod command received');
        
        const embed = {
            color: 0xFF0000,
            title: '🚀 ก่อน Deploy Production ต้องทำอะไรบ้าง?',
            description: 'ดู Checklist สำคัญก่อน Deploy Production',
            image: {
                url: 'https://img.youtube.com/vi/NKaPcagEKe8/maxresdefault.jpg'
            },
            fields: [
                {
                    name: '📺 ดูวิดีโอ',
                    value: '[คลิกที่นี่เพื่อดูวิดีโอ](https://www.youtube.com/watch?v=NKaPcagEKe8)',
                    inline: false
                }
            ],
            footer: {
                text: 'Before Production Checklist'
            }
        };

        // Send embed
        message.channel.send({ embeds: [embed] }).catch(err => {
            console.error('Error sending beforeprod embed:', err.message);
        });

        // Send YouTube link directly (Discord will show video preview)
        message.channel.send('https://www.youtube.com/watch?v=NKaPcagEKe8').catch(err => {
            console.error('Error sending YouTube link:', err.message);
        });
    }
});

// API endpoint to get voice channel members
app.get('/api/voice-channels/:guildId/:channelId/members', async (req, res) => {
    try {
        const { guildId, channelId } = req.params;
        
        
        // Get the guild
        const guild = client.guilds.cache.get(guildId);
        if (!guild) {
            return res.status(404).json({ 
                error: 'Guild not found or bot not in guild',
                guildId: guildId 
            });
        }

        // Get the voice channel
        const channel = guild.channels.cache.get(channelId);
        if (!channel) {
            return res.status(404).json({ 
                error: 'Channel not found',
                channelId: channelId 
            });
        }

        if (channel.type !== 2) { // ChannelType.GuildVoice = 2
            return res.status(400).json({ 
                error: 'Channel is not a voice channel',
                channelType: channel.type 
            });
        }
        const ignoredMembers = ['n8nnotify', 'ClickUp', 'theporing', 'Notion', 'Voice Recorder'];

        // Get members in the voice channel
        const members = channel.members.map(member => ({
            id: member.user.id,
            username: member.user.username,
            displayName: member.displayName,
            discriminator: member.user.discriminator,
            avatar: member.user.displayAvatarURL(),
            joinedAt: member.voice.channelId === channelId ? new Date() : null,
            muted: member.voice.mute,
            deafened: member.voice.deaf,
            selfMuted: member.voice.selfMute,
            selfDeafened: member.voice.selfDeaf,
            streaming: member.voice.streaming,
            videoEnabled: member.voice.selfVideo
        }));

        // Fetch all guild members for additional info
        await guild.members.fetch();
        
        // Get all members in the guild
        const allGuildMembers = guild.members.cache.map(member => ({
            id: member.user.id,
            username: member.user.username,
            globalName: member.user.globalName,
            displayName: member.displayName,
            discriminator: member.user.discriminator,
            avatar: member.user.displayAvatarURL(),
            bot: member.user.bot,
            joinedAt: member.joinedAt,
            premiumSince: member.premiumSince,
            roles: member.roles.cache
                .filter(role => role.id !== guild.id) // Remove @everyone role
                .map(role => ({
                    id: role.id,
                    name: role.name,
                    color: role.hexColor,
                    position: role.position
                })),
            permissions: member.permissions.toArray(),
            status: member.presence ? member.presence.status : 'offline',
            activities: member.presence ? member.presence.activities.map(activity => ({
                name: activity.name,
                type: activity.type,
                state: activity.state,
                details: activity.details
            })) : [],
            voiceChannel: member.voice.channel ? {
                id: member.voice.channel.id,
                name: member.voice.channel.name,
                muted: member.voice.mute,
                deafened: member.voice.deaf,
                selfMuted: member.voice.selfMute,
                selfDeafened: member.voice.selfDeaf
            } : null
        }));

        // Filter out ignored members from allGuildMembers
        const filteredMembers = allGuildMembers.filter(member => 
            !ignoredMembers.includes(member.username) && 
            !ignoredMembers.includes(member.displayName)
        );

        // Get members currently in voice channel (displayNames only)
        const membersInVoice = members.map(member => member.displayName);
        
        // Get all members (displayNames only, excluding ignored)
        const allMemberNames = filteredMembers.map(member => member.displayName);
        
        // Get members who are NOT in voice channel
        const membersNotInVoice = allMemberNames.filter(displayName => 
            !membersInVoice.includes(displayName)
        );

        res.json({
            success: true,
            channel: {
                id: channel.id,
                name: channel.name,
                type: 'voice'
            },
            memberCount: members.length,
            // members: membersInVoice,
            // allMember: allMemberNames,
            notInVoice: membersNotInVoice
        });

    } catch (error) {
        console.error('Error fetching voice channel members:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message 
        });
    }
});

// API endpoint to get all voice channels and their members in a guild
app.get('/api/voice-channels/:guildId', async (req, res) => {
    try {
        const { guildId } = req.params;
        
        // Get the guild
        const guild = client.guilds.cache.get(guildId);
        if (!guild) {
            return res.status(404).json({ 
                error: 'Guild not found or bot not in guild',
                guildId: guildId 
            });
        }

        // Get all voice channels
        const voiceChannels = guild.channels.cache
            .filter(channel => channel.type === 2) // ChannelType.GuildVoice = 2
            .map(channel => ({
                id: channel.id,
                name: channel.name,
                memberCount: channel.members.size,
                members: channel.members.map(member => ({
                    id: member.user.id,
                    username: member.user.username,
                    displayName: member.displayName,
                    avatar: member.user.displayAvatarURL(),
                    muted: member.voice.mute,
                    deafened: member.voice.deaf,
                    selfMuted: member.voice.selfMute,
                    selfDeafened: member.voice.selfDeaf,
                    streaming: member.voice.streaming,
                    videoEnabled: member.voice.selfVideo
                }))
            }));

        res.json({
            success: true,
            guild: {
                id: guild.id,
                name: guild.name
            },
            voiceChannels: voiceChannels,
            totalMembers: voiceChannels.reduce((sum, channel) => sum + channel.memberCount, 0)
        });

    } catch (error) {
        console.error('Error fetching guild voice channels:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message 
        });
    }
});

// API endpoint to get all members in a guild
app.get('/api/guild/:guildId/members', async (req, res) => {
    try {
        const { guildId } = req.params;
        
        // Get the guild
        const guild = client.guilds.cache.get(guildId);
        if (!guild) {
            return res.status(404).json({ 
                error: 'Guild not found or bot not in guild',
                guildId: guildId 
            });
        }

        // Fetch all members if not cached
        await guild.members.fetch();

        // Get all members
        const members = guild.members.cache.map(member => ({
            id: member.user.id,
            username: member.user.username,
            globalName: member.user.globalName,
            displayName: member.displayName,
            discriminator: member.user.discriminator,
            avatar: member.user.displayAvatarURL(),
            bot: member.user.bot,
            joinedAt: member.joinedAt,
            premiumSince: member.premiumSince,
            roles: member.roles.cache
                .filter(role => role.id !== guild.id) // Remove @everyone role
                .map(role => ({
                    id: role.id,
                    name: role.name,
                    color: role.hexColor,
                    position: role.position
                })),
            permissions: member.permissions.toArray(),
            status: member.presence ? member.presence.status : 'offline',
            activities: member.presence ? member.presence.activities.map(activity => ({
                name: activity.name,
                type: activity.type,
                state: activity.state,
                details: activity.details
            })) : [],
            voiceChannel: member.voice.channel ? {
                id: member.voice.channel.id,
                name: member.voice.channel.name,
                muted: member.voice.mute,
                deafened: member.voice.deaf,
                selfMuted: member.voice.selfMute,
                selfDeafened: member.voice.selfDeaf
            } : null
        }));

        // Sort members by join date (newest first)
        members.sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt));

        res.json({
            success: true,
            guild: {
                id: guild.id,
                name: guild.name,
                memberCount: guild.memberCount,
                owner: guild.ownerId,
                createdAt: guild.createdAt
            },
            members: members,
            totalMembers: members.length,
            onlineMembers: members.filter(m => m.status !== 'offline').length,
            botMembers: members.filter(m => m.bot).length,
            humanMembers: members.filter(m => !m.bot).length,
            membersInVoice: members.filter(m => m.voiceChannel).length
        });

    } catch (error) {
        console.error('Error fetching guild members:', error);
        res.status(500).json({ 
            error: 'Internal server error',
            message: error.message 
        });
    }
});

// API endpoint to get bot status
app.get('/api/status', (req, res) => {
    res.json({
        success: true,
        bot: {
            ready: client.isReady(),
            user: client.user ? {
                id: client.user.id,
                username: client.user.username,
                tag: client.user.tag
            } : null,
            guilds: client.guilds.cache.size,
            uptime: client.uptime ? Math.floor(client.uptime / 1000) : 0
        }
    });
});

// API endpoint to check members not in voice channel (with custom member list)
app.post('/api/voice-channels/:guildId/:channelId/check-absent', async (req, res) => {
    try {
        const { guildId, channelId } = req.params;
        const { members } = req.body;

        // Validate input
        if (!members || !Array.isArray(members)) {
            return res.status(400).json({
                error: 'Invalid request body',
                message: 'Expected "members" array in request body',
                example: {
                    members: ['User One', 'User Two', 'User Three']
                }
            });
        }

        // Get the guild
        const guild = client.guilds.cache.get(guildId);
        if (!guild) {
            return res.status(404).json({
                error: 'Guild not found or bot not in guild',
                guildId: guildId
            });
        }

        // Get the voice channel
        const channel = guild.channels.cache.get(channelId);
        if (!channel) {
            return res.status(404).json({
                error: 'Channel not found',
                channelId: channelId
            });
        }

        if (channel.type !== 2) {
            return res.status(400).json({
                error: 'Channel is not a voice channel',
                channelType: channel.type
            });
        }

        // Get members currently in voice channel
        const membersInVoiceChannel = channel.members.map(member => member.displayName);

        // Find members not in voice channel
        const absentMembers = members.filter(memberName => 
            !membersInVoiceChannel.includes(memberName)
        );

        // Response
        res.json({
            success: true,
            channel: {
                id: channel.id,
                name: channel.name
            },
            totalMembers: members.length,
            presentCount: members.length - absentMembers.length,
            absentCount: absentMembers.length,
            absentMembers: absentMembers
        });

    } catch (error) {
        console.error('Error checking absent members:', error);
        res.status(500).json({
            error: 'Internal server error',
            message: error.message
        });
    }
});

// Error handling for Discord client
client.on('error', (error) => {
    console.error('Discord client error:', error);
});

// Start the server
app.listen(PORT, () => {
    console.log(`🚀 API Server is running on http://localhost:${PORT}`);
    console.log(`📋 Available endpoints:`);
    console.log(`   GET /api/status - Bot status`);
    console.log(`   GET /api/guild/:guildId/members - All members in guild`);
    console.log(`   GET /api/voice-channels/:guildId - All voice channels in guild`);
    console.log(`   GET /api/voice-channels/:guildId/:channelId/members - Members in specific voice channel`);
    console.log(`   POST /api/voice-channels/:guildId/:channelId/check-absent - Check absent members from custom list`);
    console.log(`\n🤖 Available Discord Commands:`);
    console.log(`   !checkin - เช็คชื่อใน voice channel ที่คุณอยู่`);
    console.log(`   !notinvoice <channel_id> - เช็คชื่อใน voice channel ที่ระบุ`);
    console.log(`   !beforeprod - แสดง Before Production Checklist`);
    console.log(`   !help - แสดงคำสั่งทั้งหมด`);
});

// Login to Discord
client.login(process.env.DISCORD_TOKEN).catch(console.error);

module.exports = { client, app };