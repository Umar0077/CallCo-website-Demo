# Research and information architecture

[Callflow](https://www.callflowmarketing.com/) foregrounds an inquiry path, explains services in sequence and separates recruitment. [Mars](https://marsbpo.org/) shows location, requirements and application links directly alongside each opportunity. [Lusion](https://lusion.co/) combines a clear proposition with scroll cues and media controls. [Lusion v2](https://v2.lusion.co/) makes scene changes a storytelling device. These observations are from accessible page content. No reference layouts, media or business claims are reused. See the company and engineering notes for evidence and limits.

## Visitor journeys

Shared floating navigation, jump to main content, footer directory and motion controls. Each page has a stable URL and renders meaningful HTML.

1. Home → split hero with distinct service and career paths → about → services → campaigns → a possible campaign plan → reasons to talk → careers → workplace gallery → contact.
2. About → founding, place, Bali Tech attribution and areas of work → culture → contact.
3. Services → engagement, outreach and BPO from the brief → tailored inquiry.
4. Campaigns → filter reported categories → ask about a particular campaign.
5. Careers → filter roles or explore areas of interest → save locally → apply with a PDF and consent. Include FAQ.
6. Contact → inquiry with context → call, email, WhatsApp, social profiles and map.
7. Privacy and terms linked to consent and footer. No public submissions index.

## Editorial architecture

A single versioned JSON source supplies site copy, office data, gallery, services, campaigns, jobs and FAQ. A local editing tool lets trusted maintainers review changes before rebuilding. Server routes validate, deduplicate and save forms privately. Store sensitive data outside the web tree and outside the synced workspace.

## Art direction

The site uses a 12-column layout with generous gutters, Geist sans, close-set display lines, fine outlines and small uppercase navigation cues. The CallCo logo sets the accent colour to #FF8600. White lettering, charcoal backgrounds and silver glass highlights keep the focus on orange actions and illustrations. Use the shared palette in `frontend/styles/globals.css` and dark text on filled orange buttons. The metallic headset uses matching amber and ivory lighting. Render its static fallback with `scripts/poster.mjs` whenever the scene changes.
