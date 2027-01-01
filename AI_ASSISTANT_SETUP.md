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
Visitors send messages, receive replies with prior conversation context, and choose Finish & send. They review/edit the summary, enter their name/email, and explicitly consent to submission. Unsubmitted conversations are held in the current browser page only; Google receives messages when live AI is active. Name/email fields on the final review screen are not sent to Gemini.

Submitted summaries are stored in the existing contact_requests table, project=ai, with full transcript in ai_chat_enquiries. The DB defaults to instance/contact.sqlite3. Each submission ID is unique and retries reuse the reference. The optional SMTP notification is attempted after saving; email_status records sent, failed, not_configured or pending. Email failure does not discard the enquiry. Failed/pending emails require operator review; no automatic retry worker is configured. Keep the DB private, back it up, and define a retention policy before public launch. Add per-IP gateway throttling for production; in-process request caps are included.

## Verification
```bash
source .venv/bin/activate
python -m unittest test_ai_experience test_contact_inbox test_blog_pages -v
./run.sh
```

Open http://127.0.0.1:5062 and use Ask AI. Test multiple messages, Finish & send, summary editing, consent, receipt reference, and DB entry. With live credentials, test actual provider replies and email receipt as well.

Inspect saved enquiries privately on the server:
```bash
sqlite3 instance/contact.sqlite3 "SELECT c.reference,c.created_at,c.name,c.email,a.email_status FROM contact_requests c JOIN ai_chat_enquiries a ON a.request_id=c.id ORDER BY c.id DESC LIMIT 20;"
```
