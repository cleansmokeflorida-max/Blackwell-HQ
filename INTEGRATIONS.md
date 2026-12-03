# Plugin & Integration Registry

Snapshot of connectors visible in the 2026-12-03 Claude session. "Connected" means the tools loaded; account access is checked only when first used.
No integration may spend money or publish publicly without owner approval.

## Connected
| Integration | Use for | Projects |
|---|---|---|
| Gmail (2 accounts) | Drafts, outreach, customer replies (drafts only unless approved) | All |
| Canva | Ad creative, thumbnails, social graphics | All |
| OpusClip | Long video → viral short clips, captions, scheduling | MEGOSHOWDJ, SmokeSesh |
| vidIQ | YouTube/TikTok/IG trend + keyword research, title/thumbnail scoring | All |
| Metricool | Schedule posts, best-time-to-post, analytics | All |
| TikTok for Business | TikTok ads reporting/campaigns (spend = approval needed) | All |
| Lena (Meta ads) | Facebook/Instagram campaigns + insights (spend = approval needed) | All |
| Windsor.ai (social) | Organic IG/FB/TikTok/YouTube analytics → scoreboard | All |
| Supermetrics | Cross-channel marketing data | All |
| ElevenLabs | Voiceovers, AI images/video for ads | All |
| Gamma | Pitch decks, one-pagers | HQ |
| Framer | Landing pages | All |
| Shopify / Fourthwall | Merch stores, membership tiers (Fourthwall) | MEGOSHOWDJ, SmokeSesh |
| Supabase | Database/auth for production memberships | SmokeSesh, SoCleanSocial |
| Make | Automations (n8n-style workflows) | All |
| CometChat | Member chat/community | SmokeSesh |
| Zoom, Scriptivox | Meetings, transcripts | HQ |
| Spotify | Playlists for DJ promo | MEGOSHOWDJ |
| Cloudflare (bindings) | Workers/D1/KV/R2 hosting (server deprecated; use Cloudflare API MCP) | All |

## Failed to connect (network policy blocked the host)
Figma, Intercom, Asana, Atlassian, GitHub plugin, Linear, Notion, PagerDuty, Slack, SpriteCook, SuperMe.

## Needs sign-in
Datadog (authorize in claude.ai connector settings).

## GitHub
- Account `cleansmokeflorida-max`, with push access to: chrome-cove-production, megoshow-feed, slot-machine-boy, astro-blog-starter-template, test.
- `gh` CLI token in this environment is **invalid**, so new repos can't be created from here.

## Status checks (2026-12-03)
| Integration | Result |
|---|---|
| ElevenLabs | **Blocked**: "Your subscription has a failed or incomplete payment." Owner must settle the latest ElevenLabs invoice. No generation ran, nothing charged. |
| Canva | 4 logo drafts created, then **AI credit quota exceeded**. The owner rejected all 4 drafts: **WRONG / ERROR / BAD**, never use (IDs in `agents/brief.json` rejectedAssets). |
| Framer | Read-only inspection of the "sochill" project. No edits. |
| GitHub | Push works through the session proxy; the `gh` CLI token is invalid. |
