/** Marketplace products added automatically the first time the bot starts. Edit later with /product. */
module.exports = [
  { name: 'Paid Channel', robloxId: '2099966147', desc: 'Your own paid channel in the server for 14 days (2 weeks).' },
  { name: 'Queue Bypass', robloxId: '2101789497', desc: 'Skip the queue - your order gets started sooner.' },
  { name: 'Instant Post', robloxId: '2101705419', desc: 'Your post goes up instantly, no waiting.' },
  { name: 'Sponsored Giveaway', robloxId: '2102005419', desc: 'Sponsor a giveaway - comes with an @everyone ping.' },
  { name: 'Everyone Ping Ad', robloxId: '2098364263', desc: 'Advertise with an @everyone ping to reach all members.' },
  { name: 'Here Ping Ad', robloxId: '2100452144', desc: 'Advertise with an @here ping to reach active members.' },
  { name: 'Prism+', robloxId: '2099294191', desc: 'Unlock the Prism+ perks.' },
  { name: 'Donation', robloxId: '2101771484', desc: 'Support Prism - thank you!' },
].map((p) => ({ type: 'GamePass', robux: null, ...p }));
