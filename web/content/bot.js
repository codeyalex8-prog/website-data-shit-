// Prism public bot page content (the bot in the guardian-bot folder).
module.exports = {
  "available": "public",
  "categories": [
    {
      "id": "setup",
      "label": "Setup",
      "desc": "One admin panel to set up roles, channels, tickets, welcome, FAQ, rules, self roles and automod."
    },
    {
      "id": "mod",
      "label": "Moderation",
      "desc": "Ban, kick, timeout, warn, purge, slowmode and channel locks, all logged."
    },
    {
      "id": "util",
      "label": "Utility",
      "desc": "Help, FAQ lookup, user and server info."
    },
    {
      "id": "fun",
      "label": "Fun",
      "desc": "20 fun commands: polls, trivia, games and more."
    }
  ],
  "commands": [
    {
      "name": "/setup",
      "category": "setup",
      "level": "admin",
      "desc": "Open the server setup panel (administrators only).",
      "usage": "/setup"
    },
    {
      "name": "/testwelcome",
      "category": "setup",
      "level": "admin",
      "desc": "Preview the welcome message.",
      "usage": "/testwelcome [post]"
    },
    {
      "name": "/help",
      "category": "util",
      "level": "everyone",
      "desc": "See everything the bot can do.",
      "usage": "/help"
    },
    {
      "name": "/faq",
      "category": "util",
      "level": "everyone",
      "desc": "Look up a frequently asked question.",
      "usage": "/faq question"
    },
    {
      "name": "/userinfo",
      "category": "util",
      "level": "everyone",
      "desc": "Show information about a member.",
      "usage": "/userinfo [user]"
    },
    {
      "name": "/serverinfo",
      "category": "util",
      "level": "everyone",
      "desc": "Show information about this server.",
      "usage": "/serverinfo"
    },
    {
      "name": "/avatar",
      "category": "util",
      "level": "everyone",
      "desc": "Show a member avatar.",
      "usage": "/avatar [user]"
    },
    {
      "name": "/ping",
      "category": "util",
      "level": "everyone",
      "desc": "Check the bot latency.",
      "usage": "/ping"
    },
    {
      "name": "/ban",
      "category": "mod",
      "level": "admin",
      "desc": "Ban a user from the server.",
      "usage": "/ban user"
    },
    {
      "name": "/unban",
      "category": "mod",
      "level": "admin",
      "desc": "Unban a user by ID.",
      "usage": "/unban user_id"
    },
    {
      "name": "/kick",
      "category": "mod",
      "level": "admin",
      "desc": "Kick a member from the server.",
      "usage": "/kick member"
    },
    {
      "name": "/timeout",
      "category": "mod",
      "level": "mod",
      "desc": "Time a member out.",
      "usage": "/timeout member duration"
    },
    {
      "name": "/untimeout",
      "category": "mod",
      "level": "mod",
      "desc": "Remove a timeout from a member.",
      "usage": "/untimeout member"
    },
    {
      "name": "/warn",
      "category": "mod",
      "level": "mod",
      "desc": "Warn a member (auto timeout at 3 warnings).",
      "usage": "/warn member reason"
    },
    {
      "name": "/warnings",
      "category": "mod",
      "level": "mod",
      "desc": "View warnings for a member.",
      "usage": "/warnings member"
    },
    {
      "name": "/clearwarnings",
      "category": "mod",
      "level": "admin",
      "desc": "Clear all warnings for a member.",
      "usage": "/clearwarnings member"
    },
    {
      "name": "/purge",
      "category": "mod",
      "level": "mod",
      "desc": "Delete recent messages.",
      "usage": "/purge amount"
    },
    {
      "name": "/slowmode",
      "category": "mod",
      "level": "mod",
      "desc": "Set slowmode in this channel.",
      "usage": "/slowmode seconds"
    },
    {
      "name": "/lock",
      "category": "mod",
      "level": "mod",
      "desc": "Lock this channel.",
      "usage": "/lock"
    },
    {
      "name": "/unlock",
      "category": "mod",
      "level": "mod",
      "desc": "Unlock this channel.",
      "usage": "/unlock"
    },
    {
      "name": "/nick",
      "category": "mod",
      "level": "mod",
      "desc": "Change or reset a member nickname.",
      "usage": "/nick member"
    },
    {
      "name": "/wouldyourather",
      "category": "fun",
      "level": "everyone",
      "desc": "Get a would you rather question with live voting.",
      "usage": "/wouldyourather"
    },
    {
      "name": "/poll",
      "category": "fun",
      "level": "everyone",
      "desc": "Create a poll with up to 4 options.",
      "usage": "/poll question option1 option2"
    },
    {
      "name": "/trivia",
      "category": "fun",
      "level": "everyone",
      "desc": "Answer a random trivia question.",
      "usage": "/trivia"
    },
    {
      "name": "/8ball",
      "category": "fun",
      "level": "everyone",
      "desc": "Ask the magic eight ball.",
      "usage": "/8ball question"
    },
    {
      "name": "/coinflip",
      "category": "fun",
      "level": "everyone",
      "desc": "Flip a coin.",
      "usage": "/coinflip"
    },
    {
      "name": "/dice",
      "category": "fun",
      "level": "everyone",
      "desc": "Roll one or more dice.",
      "usage": "/dice"
    },
    {
      "name": "/rps",
      "category": "fun",
      "level": "everyone",
      "desc": "Play rock paper scissors against the bot.",
      "usage": "/rps choice"
    },
    {
      "name": "/joke",
      "category": "fun",
      "level": "everyone",
      "desc": "Hear a joke.",
      "usage": "/joke"
    },
    {
      "name": "/topic",
      "category": "fun",
      "level": "everyone",
      "desc": "Get a conversation starter.",
      "usage": "/topic"
    },
    {
      "name": "/randomfact",
      "category": "fun",
      "level": "everyone",
      "desc": "Learn a random fact.",
      "usage": "/randomfact"
    },
    {
      "name": "/quote",
      "category": "fun",
      "level": "everyone",
      "desc": "Get a motivational line.",
      "usage": "/quote"
    },
    {
      "name": "/choose",
      "category": "fun",
      "level": "everyone",
      "desc": "Let the bot choose between options.",
      "usage": "/choose options"
    },
    {
      "name": "/rate",
      "category": "fun",
      "level": "everyone",
      "desc": "Get a rating out of 10.",
      "usage": "/rate thing"
    },
    {
      "name": "/ship",
      "category": "fun",
      "level": "everyone",
      "desc": "Check the compatibility of two people.",
      "usage": "/ship first second"
    },
    {
      "name": "/hug",
      "category": "fun",
      "level": "everyone",
      "desc": "Give someone a hug.",
      "usage": "/hug user"
    },
    {
      "name": "/slap",
      "category": "fun",
      "level": "everyone",
      "desc": "Playfully slap someone with a random object.",
      "usage": "/slap user"
    },
    {
      "name": "/compliment",
      "category": "fun",
      "level": "everyone",
      "desc": "Compliment someone.",
      "usage": "/compliment"
    },
    {
      "name": "/roast",
      "category": "fun",
      "level": "everyone",
      "desc": "Give someone a light hearted roast.",
      "usage": "/roast"
    },
    {
      "name": "/reverse",
      "category": "fun",
      "level": "everyone",
      "desc": "Reverse some text.",
      "usage": "/reverse text"
    },
    {
      "name": "/mock",
      "category": "fun",
      "level": "everyone",
      "desc": "Convert text to alternating case.",
      "usage": "/mock text"
    }
  ],
  "changelog": []
};
