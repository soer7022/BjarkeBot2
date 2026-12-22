<div align="center">
  <img src="https://i.imgur.com/fRKEGfE.jpg" align="center" style="border-radius: 50%">
</div>

# BjarkeBot

Bjarke bot is a discord bot that can play mp3 sounds.

This is the continuation of [soer7022/BjarkeBot](https://github.com/soer7022/BjarkeBot), which is archived.

## Commands

| Command | What it does |
| --- | --- |
| `/play sound:<name>` | Joins your voice channel, plays the sound, and leaves 5 seconds after it ends. |
| `/ping` | Replies with Pong! |
| `/echo input:<text>` | Repeats your text. |

## Setup

You need Node.js 22.12 or newer. ffmpeg is installed with the other packages, so there is nothing else to install.

1. Create an application at the [Discord Developer Portal](https://discord.com/developers/applications) and add a bot to it.
2. Invite the bot: in **OAuth2 → URL Generator**, tick the `bot` and `applications.commands` scopes and the **Connect** and **Speak** permissions, then open the generated link.
3. Copy `config_template.json` to `config.json` and fill in:
   - `token`: the bot token (**Bot** page)
   - `clientId`: the Application ID (**General Information** page)
   - `guildId` (optional): a server ID. With it, the commands appear in that server at once; leave it empty to register them in every server, which can take a while.

   Instead of `config.json` you can set the environment variables `DISCORD_TOKEN`, `DISCORD_CLIENT_ID` and `DISCORD_GUILD_ID`.
4. Install and run:

```sh
npm install
npm run deploy   # register the slash commands; needed again only when a command changes
npm start
```

## Docker

With `config.json` filled in:

```sh
docker compose up -d --build                        # start (and restart after reboots)
docker compose run --rm bjarkebot node deploy-commands.js   # register the slash commands
docker compose logs -f                              # see what it is doing
```

To update: `git pull && docker compose up -d --build`.

Without compose: `docker build -t bjarkebot .` and `docker run -d --restart unless-stopped -e DISCORD_TOKEN=... bjarkebot`.

## Adding sounds

Put an `.mp3` file in the `sound` folder. The file name (without `.mp3`) is the sound's name. Autocomplete reads the folder every time, so you don't need to redeploy the commands.

## Development

```sh
npm run lint
npm test
```

### Reason for the name
[![Bjarke spiller CS](https://img.youtube.com/vi/ym4ZXWPC3dQ/0.jpg)](https://www.youtube.com/watch?v=ym4ZXWPC3dQ)
