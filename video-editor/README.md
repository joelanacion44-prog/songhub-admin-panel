# Video Caption Editor

Website para lagyan ng captions ang video: awtomatikong transcription (Groq Whisper), pag-edit ng text at oras, kulay/laki/posisyon, hugis (9:16, 1:1, 16:9), voiceover (record, upload, o AI voice), trim, volume, at export.

Sa browser nangyayari ang editing at export. Audio lang (para sa captions) at script (para sa AI voice) ang ipinapadala sa server at sa Groq.

## I-deploy sa Vercel

1. Vercel → **Add New → Project** → piliin ang repo na ito. Gumawa ng **hiwalay na project** sa SongHub admin.
2. **Root Directory:** `video-editor`
3. Environment Variables:

   | Variable | Value |
   |---|---|
   | `GROQ_API_KEY` | Key mula sa console.groq.com/keys |
   | `EDITOR_PASSWORD` | Mahaba at sariling password; hinihingi bago gumawa ng captions |

4. Deploy.
5. Para sa AI voice: tanggapin ang terms ng `canopylabs/orpheus-v1-english` sa https://console.groq.com/playground?model=canopylabs%2Forpheus-v1-english

## Patakbuhin sa computer

```
EDITOR_PASSWORD=... GROQ_API_KEY=... npm run dev
```

## Limitasyon

- Kasinghaba ng video ang export, at kailangang nakabukas ang page. Naka-pause ito kapag lumipat ng tab.
- English lang ang AI voice. Para sa Tagalog, mag-record o mag-upload.
- Hindi nase-save ang voiceover kapag ni-refresh ang page; ang captions lang ang nase-save.
- MP4 ang export kung kaya ng browser; WebM kung hindi.
- Nakadepende sa memory ng device ang haba ng video na kaya. Mas mabuti ang maiikling clips sa phone.
