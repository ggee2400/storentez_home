# Storentez Gemini project chat

## Server configuration
Set these variables in the server process environment (for systemd, use a private EnvironmentFile with chmod 600). Do not commit a real key, expose it in frontend JavaScript, or send it in chat.

```ini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
AI_ENQUIRY_EMAIL=
SMTP_HOST=
SMTP_PORT=587
SMTP_FROM=
SMTP_USER=
SMTP_PASSWORD=
```

The model is configurable. Choose an eligible free-tier model in Google AI Studio (https://aistudio.google.com/). Free-tier eligibility and quotas depend on the project, and the app does not enable billing or automatically switch to paid models. Free-tier terms may permit Google to use submitted content for service improvement: keep confidential information out of chats. If the Gemini key is absent or a provider request fails, guided conversation and submission remain available. The key stays on the backend.

For local use, export the variables in your shell before running ./run.sh; the script inherits the shell environment. For SMTP use TLS on port 587 (STARTTLS) or 465 (implicit TLS). The email recipient and SMTP credentials must be set before delivery can work.

## Chat and data
The opening chat includes a short notice that project messages are saved and shared with the Storentez team. Visitors do not need to complete a form or answer a final confirmation. A chat ID groups all messages under one private enquiry reference. Every sent message is persisted before Gemini is called, and each reply updates the transcript. The assistant asks whether there is anything else to add when the discussion is complete. Visitors can optionally provide a business email in the conversation.

The delivery worker prepares the team summary after two minutes of inactivity, or as soon as the assistant issues its closing notice. It uses Gemini when configured, with a local visitor-requirements summary as fallback. It stores the summary in contact_requests (project=ai), and the transcript and delivery status in ai_auto_chats. If the visitor continues chatting, a newer revision updates the same enquiry. Email delivery is attempted for each ready revision when SMTP is configured. Repeated requests reuse the same reference. SMTP failures retry after five minutes; SMTP delivery is not exactly-once if a worker crashes after sending but before recording success. Without SMTP, the summary remains in the private inbox.

## Start the delivery worker
Local ./run.sh starts the website and worker together. For production, run python ai_chat_delivery.py --watch as a supervised service alongside the web app, using the same private environment and database. Alternatively schedule python ai_chat_delivery.py once per minute with cron. Do not run several workers unnecessarily. The persistent queue survives process restarts; the worker must be running for automatic delivery. Keep the database private, define a retention policy and update the public privacy policy for chat capture and Google processing before launch.

## Verification
```bash
source .venv/bin/activate
python -m unittest test_ai_experience test_contact_inbox test_blog_pages -v
./run.sh
```

Open http://127.0.0.1:5062 and use Ask AI. Send multiple messages, close the chat without responding, and verify the same enquiry reference and saved transcript. With live credentials, verify Gemini replies and actual email receipt. The frontend displays a simulated letter-by-letter reveal of a complete reply, not token streaming.

Inspect the latest automatic enquiries privately on the server:
```bash
sqlite3 instance/contact.sqlite3 "SELECT c.reference,c.created_at,a.revision,a.email_status,c.message FROM contact_requests c JOIN ai_auto_chats a ON a.request_id=c.id ORDER BY c.id DESC LIMIT 20;"
```
