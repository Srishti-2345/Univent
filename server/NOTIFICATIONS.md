# Email notifications

The API sends registration confirmations, event updates to active registrants when a published event's title, description, date, location, or status changes, and one reminder 24 hours before each event. Email delivery runs in a MongoDB-backed worker, so provider latency does not hold up registration or event updates. Queue entries store user/event references and delivery metadata; recipient email addresses are looked up only when a job is sent.

Reminders are rescheduled when an event's date changes, suppressed when an event is cancelled or completed, and suppressed when a registration is cancelled. Event dates are formatted using `EVENT_TIME_ZONE` (default `UTC`); scheduling uses the event's stored instant, so the reminder fires 24 hours before that instant.

## Configure Resend

1. Create a Resend account, verify a sending domain, and create an API key with email sending access.
2. Set these variables in the server environment. Keep the API key out of source control:

   ```env
   RESEND_API_KEY=re_your_key
   EMAIL_FROM=Unievent <events@your-verified-domain.example>
   EVENT_TIME_ZONE=Asia/Kolkata
   ```

3. Start the API normally. The worker polls MongoDB every two seconds. Without provider credentials, jobs stay in the queue, retry with exponential backoff, and become inspectable failures after six attempts.

`EVENT_TIME_ZONE` must be a valid IANA time zone and defaults to `UTC`.

## Inspect and retry delivery

Event managers can list delivery records for events they manage:

```http
GET /api/events/:eventId/notifications?status=failed&limit=50
Authorization: Bearer <token>
```

Supported status filters are `pending`, `processing`, `sent`, `failed`, and `skipped`. The response includes aggregate counts and recent records with attempts, timestamps, and the last provider error; it does not return student email addresses.

Retry one failed record:

```http
POST /api/events/:eventId/notifications/:notificationId/retry
Authorization: Bearer <token>
```

The retry endpoint is restricted to event managers for that event and resets the attempt counter. Resend idempotency keys use the notification record id to protect retries from duplicate sends when a provider response is lost.
