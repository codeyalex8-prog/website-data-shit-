// Run only the website (no Discord bot): npm run web
require('dotenv').config();
require('./server').start(null);
