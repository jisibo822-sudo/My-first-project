# app

Web application shell. This layer assembles the current page and read-only
workbench view, but it does not own tenant security, platform access, AI reply
generation, Hooks, or message sending.

Phase 3.4 still uses mock data and a simulated authenticated session. The page
shows human handling queue entries, conversation filters, message source labels,
manual mock replies, and manual reply draft approval state written through
domain services. It now also displays one AI candidate draft after human edit
and explicit manual mock send confirmation, including source draft/candidate,
original AI text, human final text, modification status, mock staff message id,
and the not-sent platform boundary. The app layer still does not own tenant
security, platform delivery, AI generation, queues, `sent_replies`, or Hooks.
Dynamic text rendered by the template shell must be escaped before it enters
`innerHTML`, especially customer nicknames, message previews, display labels,
draft content, human-edited final text, and message content that may later come
from real channels.
