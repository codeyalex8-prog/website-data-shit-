// EDIT ME: categories + the individual things people can buy. Add a line to `items` to add a service.
// price: null shows "Custom quote" (agreed with the handler). Set price: 10 to show a price.
// status: 'open' | 'limited' | 'closed'
const brief = { id: 'brief', label: 'Describe what you want', type: 'textarea', required: true, min: 10, max: 1500, placeholder: 'What should it do, who is it for, any ideas or examples.' };
const refs = { id: 'refs', label: 'Reference links (optional)', type: 'url', required: false, placeholder: 'https://...' };
const deadline = { id: 'deadline', label: 'Do you have a deadline? (optional)', type: 'text', required: false, max: 100, placeholder: 'e.g. needed by Friday' };
const std = [brief, refs, deadline];

const categories = [
  { id: 'web', label: 'Web Development', blurb: 'Websites, landing pages, stores and web apps built for your brand or community.' },
  { id: 'bot', label: 'Bot Development', blurb: 'Custom Discord bots and features built around how your server works.' },
  { id: 'server', label: 'Discord Server Development', blurb: 'Complete Discord server builds: channels, roles, permissions, bots and automation.' },
];

const more = {
  web: 'Web orders begin with your brief. Prism will clarify the pages, features and style, agree what is included, and keep you updated as it is built. The more detail and examples you give, the smoother it goes.',
  bot: 'Bot orders begin with a conversation about what you need. Prism will clarify the features, agree what is included, and keep you updated as it is built. The clearer your feature list, the smoother the order goes.',
  server: 'Server builds start with how your community works. Prism will plan the structure with you, set it up, and walk you through everything before handing it over.',
};
const mk = (category, id, name, short, description, included, requirements, extra = [], more_ = {}) => ({
  id, category, name, short, description: description + '\n\n' + more[category] + '\n\nOnce you submit your order, a private channel opens in the Prism Discord and Prism claims it. You get a DM with a link to your order page, where you can follow progress, message your handler and receive the finished work.',
  included, requirements, price: null, status: 'open',
  turnaround: 'Agreed with your handler once your order is claimed', images: [], fields: [...extra, ...std], ...more_ });
const feat = (label = 'What do you need?') => ({ id: 'features', label, type: 'textarea', required: true, min: 10, max: 1500 });

const items = [
  mk('web', 'landing-page', 'Landing Page', 'A clean one-page site for your brand, server or project.', 'A responsive landing page designed around your brand, with your content, links and call to action.', ['Responsive one-page site', 'Revisions during the order'], ['Your text, logo and links', 'Colours or style ideas']),
  mk('web', 'business-website', 'Business / Community Website', 'A multi-page website for a business or community.', 'A full website with the pages you need, such as home, about, services, contact and more.', ['Multi-page responsive site', 'Revisions during the order'], ['List of pages', 'Your content and branding']),
  mk('web', 'web-store', 'Online Store', 'A storefront to sell your products or services.', 'A store page set up to showcase and sell what you offer, built to fit your brand.', ['Store pages built to your brief'], ['What you sell', 'Payment platform you use']),
  mk('web', 'web-app', 'Custom Web App', 'A tool or dashboard built for your needs.', 'A custom web application such as a dashboard, tracker or portal, built to your feature list.', ['Web app built to your feature list'], ['List of the features you need'], [feat('Features needed')]),
  mk('web', 'web-fix', 'Website Fix / Redesign', 'Fix or refresh an existing website.', 'Describe what is wrong or what you want changed on your current site.', ['Investigation and fix or redesign'], ['Link to your current site'], [feat('What needs fixing or changing?')]),
  mk('bot', 'custom-bot', 'Custom Discord Bot', 'A bot built for your server from scratch.', 'A bot designed around the features you describe, built and handed over to you.', ['Bot built to your feature list', 'Guidance on setting it up'], ['List of the features you want'], [feat('Features needed')]),
  mk('bot', 'bot-feature', 'Add a Feature to a Bot', 'Extra commands or systems for a bot you already have.', 'Add something new to an existing bot, such as a command, panel or system.', ['The new feature built and tested'], ['Description of your current bot'], [feat('What should be added?')]),
  mk('bot', 'bot-fix', 'Bot Fix / Review', 'Get a broken bot looked at.', 'Describe what is wrong and Prism will look into fixing it.', ['Investigation and fix'], ['Description of the problem'], [feat('What is going wrong?')]),
  mk('bot', 'bot-ticket', 'Ticket System', 'A ticket system for your server.', 'A support or order ticket system built for your server.', ['Ticket system built to your needs'], ['How tickets should work'], [feat('How should it work?')]),
  mk('bot', 'bot-mod', 'Moderation Bot', 'Moderation tools tailored to your rules.', 'Moderation commands and logging for your community.', ['Moderation features'], ['Your moderation needs'], [feat('Features needed')]),
  mk('server', 'full-server', 'Full Server Build', 'A complete Discord server set up from scratch.', 'Channels, categories, roles, permissions, welcome flow and the bots you need, all set up and organised.', ['Full structure and permissions', 'Walkthrough at handover'], ['Server theme and purpose', 'Roles and channels you want'], [feat('Describe your server')]),
  mk('server', 'server-revamp', 'Server Revamp', 'Clean up and rebuild an existing server.', 'Reorganise channels and roles, fix permissions and modernise a server that has grown messy.', ['Reorganised structure', 'Permission clean-up'], ['Access arranged with your handler'], [feat('What should change?')]),
  mk('server', 'server-bots', 'Bot & Automation Setup', 'Set up and configure bots for your server.', 'Pick, configure and connect the bots and automations your community needs.', ['Bots installed and configured'], ['Features you want covered'], [feat('What do you want automated?')]),
  mk('server', 'server-security', 'Security & Moderation Setup', 'Lock down and protect your server.', 'Permissions review, verification, anti-raid and moderation setup.', ['Security and moderation configured'], ['Your rules and concerns'], [feat('What do you want protected?')]),
];

module.exports = { categories, services: items };
