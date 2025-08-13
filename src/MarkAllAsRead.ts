import { authorize } from "./Authorize"
import { OAuth2Client } from "google-auth-library"
import { google } from "googleapis"

async function main() {
    const client = await authorize(
        "https://www.googleapis.com/auth/gmail.readonly",
    )
    await listLabels(client)
}

async function listLabels(client: OAuth2Client) {
    const gmail = google.gmail({ version: "v1", auth: client })
    const res = await gmail.users.labels.list({
        userId: "me",
    })
    const labels = res.data.labels
    if (!labels || labels.length === 0) {
        console.log("No labels found.")
        return
    }
    console.log("Labels:")
    labels.forEach((label) => {
        console.log(`- ${label.name}`)
    })
}

main().catch(console.error)
