# Contact and recruitment API contract

Use POST with browser-generated multipart/form-data. The total body limits, including multipart overhead, are 64 KiB for contact and 3 MiB + 64 KiB for applications. Keep the browser's automatic Content-Type boundary. Send each field once. Both endpoints require a same-origin Origin header. There is no public read endpoint.

## Shared validation

Import `contactSchema`, `applicationSchema`, `ContactFields`, `ApplicationFields`, `inquiryTypes`, `arrangements` and `MAX_RESUME_BYTES` from `shared/forms.ts`. Types represent Zod input for React Hook Form. Strings are trimmed for storage. Empty optional strings are allowed.

| Name | Value |
| --- | --- |
| name | 2–100 characters, single line |
| email | Valid address, at most 254 characters |
| phone | 7–15 digits, optional initial +, spaces, hyphens, dots and parentheses, at most 32 characters |
| consent | Boolean true in the client schema. Send the string `true` on the wire |
| website | Optional hidden honeypot, must be empty |
| requestId | Transport only, excluded from the form schemas. Append a UUID from crypto.randomUUID() to FormData. Reuse on retry, regenerate after success or changed data |

## POST /api/contact

| Name | Value |
| --- | --- |
| inquiryType | One of `inquiryTypes` – Business services, Campaigns, Careers, General inquiry |
| company | Optional, at most 120 characters, single line |
| message | 10–3000 characters |

## POST /api/apply

| Name | Value |
| --- | --- |
| city | 2–100 characters, single line |
| position | General interest, a value from site.interests or an active job title, at most 160 characters |
| experience | 1–500 characters of free text, e.g. “No experience yet” |
| arrangement | One of `arrangements` – Office based, Remote, Either |
| resume | Required, a File object in the client schema. Use a Controller to pass the first selected file. Send a PDF with a .pdf extension, application/pdf MIME type and 1–3,145,728 bytes. The server also parses the document and rejects protected, invalid or active PDFs |
| message | Optional, at most 3000 characters |

## Results and storage

- A durable write or an identical retry returns HTTP 200 and `{ok:true}`. Duplicate in-flight clicks should also be disabled in the UI. Reusing an existing request ID with changed content returns 409.
- All errors use `{ok:false,error:string,fields?:Record<string,string>}`. Preserve inputs and display field messages when present. Handle malformed requests (400), cross-origin requests (403), conflicts (409), excessive payloads (413), wrong media type (415), invalid fields (422), throttling (429 with Retry-After), and storage unavailable (503). Handle network and non-JSON errors with a retry message.
- Prefer PostgreSQL via DATABASE_URL. An explicitly configured, absolute CALLCO_DATA_DIR outside the project supports a single persistent Node host with private SQLite storage. Development defaults to ~/.callco-bpo. Production must have one of these settings. Review and delete via a restricted operator CLI. Retain for 90 days by default and schedule cleanup. No email delivery is implied.
